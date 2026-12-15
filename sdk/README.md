# @cassette/sdk

Read and edit the projects the [Cassette](https://trycassette.online) desktop app keeps on this
computer, from JavaScript.

This package is a thin client of the `cassette` command the app installs. It holds no editing
logic and no credential: every call runs the command, the app does the work and validates every
write with the rules its own editor uses, and nothing calls a model or Cassette's cloud. The first
time a program names a project, Cassette asks the user whether that program may use it.

```js
import {Cassette, CassetteError} from '@cassette/sdk';

const cassette = await Cassette.connect();
const [{projectId}] = await cassette.projects.list();
const project = cassette.project(projectId);

const {files} = await project.media.import(['/Users/me/clips/beach.mov']);
const {meta} = await project.timeline.read();

const write = {
  base: {projectId, documentVersion: meta.version},
  reason: 'Open on the beach',
  changes: [{
    op: 'create', entity: 'clip', type: 'video',
    value: {durationInFrames: 90, source: {kind: 'media-file', mediaFileId: files[0].mediaFileId}},
    placement: {kind: 'storyline', at: 'start'},
  }],
};
await project.timeline.check(write);          // judged as the write would be; commits nothing
try {
  await project.timeline.write(write);        // one step of Cassette's history, as this program's
} catch (error) {
  if (error instanceof CassetteError && error.code === 'stale_base') {
    // The user edited the timeline in Cassette since you read it: read again and redo the change.
  } else throw error;
}
```

## Requirements

- The Cassette desktop app with the `cassette` command, opened once so that the command is in
  `~/.local/bin`, and that folder on your `PATH`. `cassette help` says what the installed app takes.
- Node.js 20 or later.

## What it does

| | |
| --- | --- |
| `cassette.projects.list()`, `.create({title})` | The projects the app keeps here; making one asks the user. |
| `project.media.import(files)`, `.list(options)` | Files of this computer into the library, where they lie; the library. |
| `project.media.transcript(id)`, `.matches(query)`, `.search(query)` | What was said in a file; every record that holds a text; what each kind of search finds. |
| `project.timeline.read()`, `.history()`, `.changes({from})` | The document and its version; the steps of its history; what changed since a version. |
| `project.timeline.schema({entity, type})` | What a change of one kind of entity holds, as a JSON Schema. |
| `project.timeline.check(write)`, `.write(write)` | Judge a write, or commit it: whole or not at all. |
| `project.timeline.range(...)`, `.frame(...)`, `.occurrences(id)` | What plays in a range; what one frame composes to; where a file is used. |
| `project.timeline.frames({frames})` | Draws frames as the export would; answers the path of each JPEG. |
| `project.export.start(request)`, `.status(jobId)`, `.cancel(jobId)` | Renders in the app; `saved.file` once `status` is `done`. |
| `project.call(name, {values, options, input})` | Any command the installed app has, by name. |

`cassette.operations` is what the installed app's command takes. A method for a command the app
lacks throws `CassetteError` with `code: 'operation_unavailable'`: update the app.

## Errors

A call the app refuses throws `CassetteError`: `code` is the app's (`stale_base`,
`project_timeline_locked`, `rejected`, `not_allowed`, `project_not_found`, …) and `body` is the JSON
it answered, with the `diagnostics` of a rejected write. Nothing is retried for you.

- `stale_base`: the timeline moved since you read it. Read again and redo your change on it.
- `project_timeline_locked`: Cassette's agent is working on the project. Send the same write again later.
- A diagnostic `PROTECTED_SHOT_CHANGED`: the user protected that shot from automated edits.
- `not_allowed`: the user refused this program the project.

A program cannot move Cassette's history: undo and redo are the user's, in the app.

## Types

A write's frame (`TimelineWrite`, `TimelineChange`) is typed. The fields of a change's `value` and
`set` are the fields the entity has in the document `timeline.read()` returns;
`timeline.schema()` gives them for one kind of entity, and the app is what validates them.
Answers are typed loosely.
