// Run by the desktop QA harness with a throwaway profile, test footage and QA-only permissions.
import assert from 'node:assert/strict';
import {spawn, execFileSync} from 'node:child_process';
import {existsSync, readFileSync, statSync, writeFileSync, unlinkSync} from 'node:fs';
import {createInterface} from 'node:readline';
import {setTimeout as sleep} from 'node:timers/promises';
import {Cassette} from '@cassette/sdk';

const [command, media, reopen] = process.argv.slice(2);
assert.ok(command?.endsWith('/cassette-qa') && media, 'Use the Cassette desktop QA runner');
const cli = (...args) => JSON.parse(execFileSync(command, args, {encoding: 'utf8'}));
assert.deepEqual(cli('operations'), JSON.parse(readFileSync(new URL('./operations.json', import.meta.resolve('@cassette/sdk')))));
const app = await Cassette.connect({command, timeoutMs: 30_000});
assert.deepEqual(await app.projects.list(), []);
const refusal = new URL('./decline', import.meta.url);
async function decline(action) {
  writeFileSync(refusal, '', {flag: 'wx'});
  try {
    return await action();
  } finally {
    unlinkSync(refusal);
  }
}
if (reopen) {
  const saved = app.project(reopen);
  const history = await saved.timeline.history();
  assert.ok(history.groups.some((step) => step.label === '跨仓测试 🎬' && step.applied));
  assert.ok((await saved.timeline.range({startFrame: 0, endFrame: 120})).clips.some((clip) => clip.text === 'First light 🌄'));
  await assert.rejects(
    decline(() => saved.timeline.frames({frames: [0]})),
    {code: 'not_allowed'},
  );
  assert.equal((await saved.timeline.read()).revision, history.revision);
  console.log('Reopened the saved project after restart, denied media access and retained project read access');
  process.exit(0);
}
const project = await app.projects.create({title: '跨仓 🎞️', permissions: ['timeline.write', 'media.content', 'export']});
const {projectId, timeline} = project;
assert.equal((await app.projects.list())[0].title, project.title);
const other = execFileSync(process.execPath, [
  '-e',
  'process.stdout.write(require("node:child_process").execFileSync(process.argv[1], ["projects","list"]))',
  command,
]);
assert.deepEqual(JSON.parse(other).projects, []);
await assert.rejects(
  decline(() => app.projects.choose()),
  {code: 'not_allowed'},
);
assert.equal((await app.projects.choose()).projectId, projectId);
console.log('Discovery, project selection, cancellation, process isolation passed');

const imported = await project.media.import([media, media + '.missing']);
assert.ok(imported.files[0].mediaFileId && imported.files[1].refused, JSON.stringify(imported));
const id = imported.files[0].mediaFileId;
const files = [];
for await (const {page} of project.media.pages({limit: 1})) files.push(...page.files);
assert.equal(files[0].id, id);
console.log('Partial import, library paging passed');
const {revision} = await timeline.read();
const prior = (await timeline.history()).groups.length;
const batch = timeline.edit({revision, label: '跨仓测试 🎬'});
const video = batch.addMedia({type: 'video', mediaId: id, durationFrames: 30});
const right = batch.split({clip: video, atFrame: 15});
batch.addText({text: '你好，世界 🎬', durationFrames: 15, position: {anchor: right, offsetFrames: 0, lane: 1}});
await batch.check();
assert.equal((await timeline.read()).revision, revision);
const receipt = await batch.commit();
assert.equal(receipt.revision, revision + 1);
assert.equal((await batch.commit()).revision, receipt.revision);
await assert.rejects(timeline.write(batch.request()), {code: 'stale_base'});
const range = await timeline.range({startFrame: 0, endFrame: 30});
assert.ok(range.clips.some((clip) => clip.text === '你好，世界 🎬'));
assert.equal((await timeline.history()).groups.length, prior + 1);
assert.equal((await timeline.frame({frame: 20})).revision, receipt.revision);
assert.equal((await timeline.changes({from: revision})).to, receipt.revision);
assert.equal((await timeline.occurrences(id)).occurrences.length, 2);
console.log('Atomic check, split, Unicode, stale base, replay and reads passed', receipt.revision);

const drawn = await timeline.frames({frames: [0, 20], width: 320});
assert.equal(drawn.status, 'drawn', JSON.stringify(drawn));
for (const frame of drawn.frames) assert.ok(statSync(frame.file).size > 100);
await assert.rejects(project.export.start({revision}), {code: 'stale_base'});
const started = await project.export.start({revision: receipt.revision, fileName: 'QA'});
for (let i = 0; ; i++) {
  const job = await project.export.status(started.jobId);
  if (job.saved) {
    const stream = JSON.parse(
      execFileSync('ffprobe', [
        '-v',
        'error',
        '-select_streams',
        'v:0',
        '-show_entries',
        'stream=width,height,duration',
        '-of',
        'json',
        job.saved.file,
      ]),
    ).streams[0];
    assert.ok(stream.width > 0 && Number(stream.duration) > 0);
    console.log('Rendered frames and exported video passed', stream);
    break;
  }
  assert.ok(!job.errorCode && i < 100, JSON.stringify(job));
  await sleep(500);
}

// The harness extracts the published example from README and runs it against this same project.
await import('./example.mjs');
const titled = await timeline.read();
assert.equal(titled.revision, receipt.revision + 1);
assert.ok((await timeline.range({startFrame: 30, endFrame: 120})).clips.some((clip) => clip.text === 'First light 🌄'));
console.log('Packed SDK README example passed');
const captions = await app.projects.create({title: '字幕', permissions: ['timeline.write']});
const many = captions.timeline.edit({revision: (await captions.timeline.read()).revision});
const subtitles = Array.from({length: 500}, (_, i) => i + ' 旅行 🎞️ '.repeat(62));
const background = many.addGap({durationFrames: 1000});
for (const [i, text] of subtitles.entries())
  many.addText({text, durationFrames: 2, position: {anchor: background, offsetFrames: 2 * i, lane: 1}});
await many.commit();
for (let i = 0; i < 30; i++) {
  const page = await captions.timeline.range({startFrame: 0, endFrame: 1000});
  assert.deepEqual(page.clips.flatMap((clip) => (clip.text ? [clip.text] : [])).sort(), [...subtitles].sort());
}
console.log('500 Chinese captions and emoji round-tripped 30 times');
const mcp = spawn(command + '-mcp', [], {stdio: ['pipe', 'pipe', 'inherit']});
const lines = createInterface({input: mcp.stdout})[Symbol.asyncIterator]();
let next = 0;
function send(message) {
  mcp.stdin.write(JSON.stringify({jsonrpc: '2.0', ...message}) + '\n');
}
async function rpc(method, params) {
  const id = ++next;
  send({id, method, params});
  for (;;) {
    const {value: line, done} = await lines.next();
    if (done) break;
    const msg = JSON.parse(line);
    if (msg.id === id) {
      assert.ok(!msg.error, JSON.stringify(msg.error));
      return msg.result;
    }
  }
  throw Error('MCP closed before ' + method);
}
async function tool(name, args = {}, error = false) {
  const result = await rpc('tools/call', {name, arguments: args});
  assert.equal(Boolean(result.isError), error, JSON.stringify(result.content).slice(0, 400));
  return result.structuredContent;
}
try {
  await rpc('initialize', {protocolVersion: '2025-06-18', capabilities: {}, clientInfo: {name: 'qa', version: '1.0.0'}});
  send({method: 'notifications/initialized'});
  const {tools} = await rpc('tools/list', {});
  assert.ok(tools.some((t) => t.name === 'cassette_turn'));
  assert.equal((await tool('cassette_projects')).total, 0);
  const ref = {project_id: projectId};
  const opened = await tool('cassette_project_open', ref);
  assert.equal(opened.project_id, projectId);
  assert.equal(opened.timeline.document_version, titled.revision);
  assert.ok(!JSON.stringify(opened).includes('package_path'));
  assert.equal((await tool('cassette_projects')).total, 1);
  const history = await tool('cassette_history', ref);
  assert.equal(history.total, prior + 2);
  assert.equal(history.edits[0].source, 'program');
  assert.equal(history.edits[0].label, 'Opening title');
  assert.equal(history.edits[1].label, '跨仓测试 🎬');
  const denial = await decline(() => tool('cassette_turn', {...ref, message: 'QA denial test'}, true));
  assert.equal(denial.error.code, 'not_allowed');
  const otherJob = await tool('cassette_export', {...ref, job_id: started.jobId, wait_seconds: 0}, true);
  assert.equal(otherJob.error.code, 'export_job_not_found');
  const rendering = await tool('cassette_export', {...ref, file_name: 'MCP-qa.mp4', wait_seconds: 0});
  assert.ok(rendering.job_id);
  await assert.rejects(project.export.status(rendering.job_id), {code: 'export_job_not_found'});
  const exported = await tool('cassette_export', {...ref, job_id: rendering.job_id, wait_seconds: 30});
  assert.equal(exported.status, 'completed');
  assert.ok(statSync(exported.file).size > 0);
  console.log('MCP export, resume and two-way export isolation passed');
  const move = await tool('cassette_undo', {
    ...ref,
    action: 'undo',
    expected_version: history.document_version,
    expected_cursor: history.history_cursor,
  });
  assert.equal(move.status, 'awaiting_user');
  assert.equal((await timeline.read()).revision, titled.revision);
  console.log('MCP project isolation, denied Agent, history handoff passed', tools.length, 'tools');
  // The desktop harness signs out once it sees the committed step in the editor's history panel.
  while (!(await lines.next()).done) {
    /* drain outstanding notifications until the app closes the connection */
  }
  assert.deepEqual(await app.projects.list(), []);
  assert.ok(drawn.frames.every((frame) => !existsSync(frame.file)));
  console.log('Sign-out revoked SDK and MCP access and removed the temporary frames');
} finally {
  mcp.stdin.end();
  mcp.kill();
}
