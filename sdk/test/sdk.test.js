import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {Cassette, CassetteError} from '../index.js';

const contract = JSON.parse(readFileSync(new URL('../operations.json', import.meta.url), 'utf8'));
const projectId = '6f1b7c2e-5d4a-4c3b-9a8e-7f6d5c4b3a21';
const info = {projectId, title: '旅行 🎞', modifiedAt: '2026-12-16'};
const receipt = {ok: true, status: 'committed', revision: 2, created: [], warnings: [], adjustments: []};

function fixture(t, answers, available = contract) {
  const folder = mkdtempSync(path.join(tmpdir(), 'cassette-sdk-'));
  t.after(() => rmSync(folder, {recursive: true, force: true}));
  const log = path.join(folder, 'calls'), command = path.join(folder, 'cassette');
  writeFileSync(log, '');
  writeFileSync(path.join(folder, 'responses'), JSON.stringify({answers, available}));
  writeFileSync(command, `#!/usr/bin/env node
const fs = require('node:fs');
const words = process.argv.slice(2), {answers, available} = JSON.parse(fs.readFileSync(__dirname + '/responses'));
const name = words.slice(0, 2).join('.');
const input = fs.readFileSync(0, 'utf8');
if (words[0] === 'operations') return process.stdout.write(JSON.stringify(available));
const previous = fs.readFileSync(__dirname + '/calls', 'utf8').trim().split('\\n').filter(Boolean).map(line => JSON.parse(line));
fs.appendFileSync(__dirname + '/calls', JSON.stringify({words, input, name}) + '\\n');
const result = Array.isArray(answers[name]) ? answers[name][previous.filter(c => c.name === name).length] : answers[name];
process.exitCode = result?.exit ?? 0;
if (result?.body) {
  const bytes = Buffer.from(JSON.stringify(result.body));
  if (!result.cut) process.stdout.write(bytes);
  else {
    const split = bytes.indexOf('旅') + 1;
    process.stdout.write(bytes.subarray(0, split));
    setTimeout(() => process.stdout.write(bytes.subarray(split)), 30);
  }
}
`, {mode: 0o755});
  return {connect: () => Cassette.connect({command}), calls: () => readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line))};
}

test('a fresh process can choose a project and preserve split UTF-8 output', async t => {
  const host = fixture(t, {'projects.list': {body: {projects: []}}, 'projects.choose': {body: info, cut: true}});
  const app = await host.connect();
  assert.deepEqual(await app.projects.list(), []);
  const p = await app.projects.choose({permissions: ['timeline.write', 'media.content']});
  assert.equal(p.title, info.title);
  assert.deepEqual(host.calls()[1].words, ['projects','choose','--permissions','timeline.write,media.content']);
  for (const {name} of contract.operations) {
    const [group, method] = name.split('.');
    assert.equal(typeof (group === 'projects' ? app : p)[group][method], 'function', name);
  }
  assert.equal(p.call, undefined);
  assert.equal(app.run, undefined);
});

test('an uncertain commit can only replay the original batch, including references to split tails', async t => {
  const host = fixture(t, {'timeline.write': [{exit: 1}, {body: receipt}], 'timeline.check': {body: {...receipt, status: 'dry_run_ok'}}});
  const batch = (await host.connect()).project(projectId).timeline.edit({revision: 1, label: '序幕'});
  const gap = batch.addGap({durationFrames: 90});
  const end = batch.split({clip: gap, atFrame: 30});
  batch.addText({text: '旅行', durationFrames: 40, position: {anchor: end, offsetFrames: 0, lane: 1}});
  assert.deepEqual(end, {edit: 1});
  await batch.check();
  await assert.rejects(batch.commit(), error => error instanceof CassetteError && error.code === 'commit_unknown' && error.writeId === batch.writeId);
  assert.throws(() => batch.remove({clip: gap}), {code: 'already_submitted'});
  assert.deepEqual(await batch.commit(), receipt);
  const [check, first, second] = host.calls();
  assert.deepEqual(first, second);
  assert.equal(check.input, first.input);
  assert.deepEqual(first.words.slice(-2), ['--write-id', batch.writeId]);
});

test('partial imports preserve successes, transcript and matching pages honor nextOffset', async t => {
  const files = [{path: '/a', mediaFileId: 'a'}, {path: '/b', refused: 'signed_out'}];
  const host = fixture(t, {
    'media.import': {exit: 1, body: {files}},
    'media.transcript': [true, false].map(truncated => ({body: {mediaFileId: 'a', analysis: 'ready', utterances: [], truncated, ...(truncated && {nextOffset: 10})}})),
    'media.matches': [true, false].map(truncated => ({body: {truncated, matches: [], ...(truncated && {nextOffset: 30})}})),
  });
  const {media} = (await host.connect()).project(projectId);
  assert.deepEqual(await media.import(['/a','/b']), {files});
  let count = 0;
  for await (const page of media.transcripts('a')) {assert.ok(page.utterances); count++;}
  for await (const page of media.matchPages({text: 'travel'})) {assert.ok(page.matches); count++;}
  assert.equal(count, 4);
  assert.deepEqual(host.calls()[2].words.slice(-2), ['--offset','10']);
  assert.equal(JSON.parse(host.calls()[4].input).offset, 30);
});

test('an outdated app, an unavailable command and malformed responses fail explicitly', async t => {
  await assert.rejects(fixture(t, {}, {operations: contract.operations}).connect(), {code: 'incompatible_app'});
  await assert.rejects(Cassette.connect({command: path.join(tmpdir(), 'no-such-cassette-binary')}), {code: 'command_not_found'});
  const host = fixture(t, {'timeline.read': {body: {unexpected: true}}}, {...contract, operations: contract.operations.filter(op => op.name !== 'timeline.frames')});
  const {timeline} = (await host.connect()).project(projectId);
  await assert.rejects(timeline.read(), {code: 'invalid_result'});
  await assert.rejects(timeline.frames({frames: [1]}), {code: 'operation_unavailable'});
  await assert.rejects(timeline.check({revision: 0, edits: [{action: 'addGap', durationFrames: 3, extra: true}]}), {code: 'invalid_request'});
  assert.equal(host.calls().length, 1);
});

test('conflicts and busy projects never trigger automatic resubmission', async t => {
  const host = fixture(t, {'timeline.write': [{exit: 1, body: {ok: false, status: 'stale_base'}},
    {exit: 1, body: {ok: false, code: 'project_timeline_locked', retryable: true}}]});
  const {timeline} = (await host.connect()).project(projectId);
  const request = {revision: 0, edits: [{action: 'addGap', durationFrames: 50}]};
  await assert.rejects(timeline.write(request), {code: 'stale_base'});
  await assert.rejects(timeline.write(request), {code: 'project_timeline_locked', retryable: true});
  assert.equal(host.calls().length, 2);
});

test('an operation with the same name cannot silently lose a required result, action or flag', async t => {
  const live = structuredClone(contract);
  live.results['timeline.write'].required = ['ok'];
  live.operations.find(op => op.name === 'projects.choose').options = [];
  live.edit.properties.edits.items = {type: 'string'};
  const host = fixture(t, {}, live);
  const app = await host.connect();
  const batch = app.project(projectId).timeline.edit({revision: 0});
  batch.addGap({durationFrames: 1});
  await assert.rejects(app.projects.choose({permissions: ['timeline.write']}), {code: 'operation_unavailable'});
  await assert.rejects(batch.check(), {code: 'operation_unavailable'});
  await assert.rejects(batch.commit(), {code: 'operation_unavailable'});
  assert.deepEqual(host.calls(), []);
});
