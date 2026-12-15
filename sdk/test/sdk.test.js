import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chmodSync, mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {Cassette, CassetteError} from '../index.js';

const described = JSON.parse(readFileSync(new URL('../operations.json', import.meta.url), 'utf8')).operations;

const PROJECT = '6f1b7c2e-5d4a-4c3b-9a8e-7f6d5c4b3a21';
const OPERATIONS = ['projects.list', 'projects.create', 'media.import', 'timeline.read', 'timeline.write', 'timeline.range', 'media.matches', 'export.status'];

/** A stand-in for the app's command: it records each call and answers what `answers` says for the call's first two words. */
function fakeCommand(answers) {
  const folder = mkdtempSync(path.join(tmpdir(), 'cassette-sdk-')), log = path.join(folder, 'calls.jsonl'), file = path.join(folder, 'cassette');
  writeFileSync(file, `#!/usr/bin/env node
const fs = require('node:fs');
const words = process.argv.slice(2), answers = ${JSON.stringify(answers)};
let input = '';
process.stdin.on('data', chunk => {input += chunk;}).on('end', () => {
  fs.appendFileSync(${JSON.stringify(log)}, JSON.stringify({words, input}) + '\\n');
  if (words[0] === 'operations') return process.stdout.write(JSON.stringify({operations: ${JSON.stringify(OPERATIONS)}.map(name => ({name}))}));
  const answer = answers[words.slice(0, 2).join('.')] ?? {exit: 2, stderr: 'cassette: unknown'};
  if (answer.stderr) process.stderr.write(answer.stderr);
  if (answer.body !== undefined) process.stdout.write(JSON.stringify(answer.body));
  process.exitCode = answer.exit ?? 0;
});
`);
  chmodSync(file, 0o755);
  return {command: file, calls: () => readFileSync(log, 'utf8').trim().split('\n').map(line => JSON.parse(line)).filter(call => call.words[0] !== 'operations')};
}

test('each call runs the command with its words, options and JSON input, and reads the JSON it answers', async () => {
  const fake = fakeCommand({'projects.list': {body: {projects: [{projectId: PROJECT, title: 'Trip'}]}}, 'timeline.read': {body: {document: {}, meta: {version: 4}}},
    'timeline.write': {body: {status: 'committed'}}, 'timeline.range': {body: {clips: []}}, 'media.import': {body: {files: []}},
    'export.status': {body: {status: 'completed'}}});
  const cassette = await Cassette.connect({command: fake.command});
  assert.deepEqual(await cassette.projects.list(), [{projectId: PROJECT, title: 'Trip'}]);
  const project = cassette.project(PROJECT);
  assert.equal((await project.timeline.read()).meta.version, 4);
  const write = {base: {projectId: PROJECT, documentVersion: 4}, changes: []};
  assert.deepEqual(await project.timeline.write(write, {writeId: 'w1'}), {status: 'committed'});
  await project.timeline.range({startFrame: 0, endFrame: 90});
  await project.media.import(['a.mov', '/b.wav']);
  await project.export.status('job-1');
  assert.deepEqual(fake.calls(), [
    {words: ['projects', 'list'], input: ''},
    {words: ['timeline', 'read', PROJECT], input: ''},
    {words: ['timeline', 'write', PROJECT, '--write-id', 'w1'], input: JSON.stringify(write)},
    {words: ['timeline', 'range', PROJECT, '--start-frame', '0', '--end-frame', '90'], input: ''},
    {words: ['media', 'import', PROJECT, 'a.mov', '/b.wav'], input: ''},
    {words: ['export', 'status', PROJECT, 'job-1'], input: ''},
  ]);
});

test('a refusal carries the app\'s code and answer, a command the app could not read its message, and neither is retried here', async () => {
  const fake = fakeCommand({'timeline.write': {exit: 1, body: {ok: false, code: 'project_timeline_locked', retryable: true, message: 'An Agent run is working.'}},
    'timeline.read': {exit: 1, body: {ok: false, status: 'stale_base'}}, 'media.matches': {exit: 2, stderr: 'cassette: media matches reads a JSON document\n'}});
  const project = (await Cassette.connect({command: fake.command})).project(PROJECT);
  await assert.rejects(project.timeline.write({base: {projectId: PROJECT, documentVersion: 0}, changes: []}), error =>
    error instanceof CassetteError && error.code === 'project_timeline_locked' && error.exitCode === 1 && error.body.retryable === true);
  await assert.rejects(project.timeline.read(), error => error.code === 'stale_base');
  await assert.rejects(project.media.matches({text: 'x'}), error => error.code === 'usage' && error.message.includes('reads a JSON document'));
  assert.equal(fake.calls().length, 3);
});

test('an operation the installed app lacks says to update the app, and a missing command says to install it', async () => {
  const fake = fakeCommand({});
  const project = (await Cassette.connect({command: fake.command})).project(PROJECT);
  await assert.rejects(project.timeline.frames({frames: [0]}), error => error.code === 'operation_unavailable' && error.message.includes('update the Cassette desktop app'));
  assert.equal(fake.calls().length, 0);
  await assert.rejects(Cassette.connect({command: path.join(tmpdir(), 'no-such-cassette-command')}), error => error.code === 'command_not_found');
});

test('every command the app describes has a method here, called by the words the app reads', async () => {
  // operations.json is what `cassette operations` printed; a command the app adds fails here until it has a method.
  const fake = fakeCommand({});
  const cassette = new Cassette(fake.command, described);
  const project = cassette.project(PROJECT);
  for (const {name} of described) {
    const [group, method] = name.split('.');
    const owner = group === 'projects' ? cassette.projects : project[group];
    assert.equal(typeof owner?.[method], 'function', `no method for ${name}`);
  }
  // Each option a method names is one the app takes for that command.
  const taken = Object.fromEntries(described.map(operation => [operation.name, new Set((operation.options ?? []).map(option => `--${option.name}`))]));
  await Promise.allSettled([
    project.timeline.write({base: {projectId: PROJECT, documentVersion: 0}, changes: []}, {writeId: 'w'}),
    project.timeline.schema({entity: 'clip', type: 'video'}), project.timeline.range({startFrame: 0, endFrame: 1, sequence: 's'}),
    project.timeline.frame({frame: 0, sequence: 's'}), project.timeline.occurrences('m', {startUs: 0, endUs: 1}), project.timeline.changes({from: 0, to: 1}),
    project.media.transcript('m', {startUs: 0, endUs: 1}),
    project.media.list({kind: 'video', search: 'a', rejected: 'show', sort: 'name', direction: 'asc', offset: 0, limit: 1}),
  ]);
  assert.equal(fake.calls().length, 8);
  for (const {words} of fake.calls()) {
    const options = words.filter(word => word.startsWith('--'));
    assert.deepEqual(options.filter(option => !taken[words.slice(0, 2).join('.')].has(option)), [], words.join(' '));
  }
});
