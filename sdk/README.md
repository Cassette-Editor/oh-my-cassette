# @cassette/sdk

Automate a local Cassette project with JavaScript or TypeScript. Node.js 20+ and a desktop build that exposes the public editing actions are required. The package uses the app's `cassette` command and has no runtime dependencies. Install from this checkout with `npm install ./sdk` at the repository root, or install the published package with `npm install @cassette/sdk` when available.

## Add an editable title card

Open Cassette. Run the following as an ES module and select a test project. This appends a 90-frame gap and places text over the first 60 frames. The project gains one history entry.

```js
import {Cassette} from '@cassette/sdk';

const app = await Cassette.connect();
const project = await app.projects.choose({permissions: ['timeline.write']});
const {revision} = await project.timeline.read();
const batch = project.timeline.edit({revision, label: 'Opening title'});
const background = batch.addGap({durationFrames: 90});
batch.addText({
  text: 'First light 🌄',
  durationFrames: 60,
  position: {anchor: background, offsetFrames: 0, lane: 1},
});
await batch.check();
const receipt = await batch.commit();
console.log(receipt.revision, receipt.created);
```

## Permissions

- Discovery uses `cassette operations`. Check `app.operations` for availability. An older build may need an update. Pass `{command: '/absolute/path/to/cassette', timeoutMs: 30000, signal}` to configure the executable, timeout or cancellation.
- `app.projects.list()` starts empty. Use `choose()` or `create({title})`. With a known ID, `app.project(id)` gives you a handle. The app checks access when it receives a command.
- Keep related calls in one Node process. Only run trusted code in it. Each project has its own read approval, with separate grants for `media.content`, `timeline.write` and `export`. Request these together in `permissions` when choosing or creating a project. The app asks separately for each import.
- Settings › Advanced lets you revoke a grant. Process exit, app exit and account changes end access. The SDK holds no account token. Sign in to the app for features such as importing into its media library. MCP connections have separate permissions.

## Read only what you need

`timeline.read()` gives a revision and sequence summaries. Use `timeline.range({startFrame: 0, endFrame: 90})` for clips and transitions. End points are exclusive. Timeline positions are frames, source intervals are microseconds. For a sequence with frame rate `fps`, frame `n` begins at `n * fps.den / fps.num` seconds. Use `frame` for layer information, `frames` for temporary JPEGs, `changes` to compare revisions, `occurrences` for source usage and `history` to inspect edits. Copy any frames you need before the process exits.

`media.import(absolutePaths)` returns a result for every file. Keep successes and retry only failures. Iterate `media.pages({limit: 50})`, `media.transcripts(id)` or `media.matchPages({text: 'hello'})` with `for await`. Restart a library scan on `stale_page`. Use `media.search({query})` for relevant source ranges.

## Write and recover

Use `timeline.schema()` for public input fields. A batch supports `addMedia`, `addGap`, `addText`, `trim`, `split`, `move`, `rename`, `renameSequence`, `setText`, `setVolume`, `transform`, `remove`, `addTransition` and `removeTransition`. Place text on a connected lane. A split takes an absolute timeline frame inside the clip and returns a reference to its right half. Batch references are local. Use the IDs in `receipt.created` for later work.

A check reserves nothing. Commit applies the entire batch or rejects it. Only the user can undo in Cassette. Inspect `CassetteError.code` and `body`.

| Result | Recovery |
| --- | --- |
| `commit_unknown` | Call the same batch's `commit()` again. For crash recovery save `batch.request()` and `batch.writeId` before submitting, then use `timeline.write(request, {writeId})` with those identical values. |
| `stale_base` | Read the new head and affected range, then decide on a fresh batch. |
| `project_timeline_locked` | Wait for the Agent to finish and read again. |
| `rejected` | Inspect diagnostics. Leave protected shots unchanged. |
| `not_allowed` | Respect the selection or permission decision. |
| `incompatible_app`, `operation_unavailable`, `invalid_result` | Check the installed app and SDK together. |

When asked to export, use `project.export.start({revision: receipt.revision})` and follow `project.export.status(jobId)` in the same process. A completed job with a local file reports `saved.file`. The starting process may cancel its own job with `project.export.cancel(jobId)`.

For creative delegation, plan approval or conversations, use the desktop MCP tools. The SDK never calls Cassette Agent.
