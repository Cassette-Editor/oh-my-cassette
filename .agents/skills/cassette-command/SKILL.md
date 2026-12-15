---
name: cassette-command
license: MIT
description: Edit a Cassette project's timeline yourself with the Cassette desktop app's `cassette` command or the `@cassette/sdk` package, reading the timeline, writing exact changes, importing files, reading transcripts and exporting, without Cassette's editing agent. Use only when the user asks you to script or automate edits, to use the cassette command or SDK, or to make the edits yourself. For an ordinary editing request ("trim the intro", "add subtitles", "make a 30-second cut") use cassette-video-edit, which asks Cassette's agent.
---

# The cassette command

The Cassette desktop app installs a `cassette` command beside `cassette-mcp`. Each run hands one
command to the app on this computer, prints one JSON document and exits. Everything is done by
the app: it validates every write with the rules its own editor uses, and nothing here calls a
model or Cassette's cloud. `@cassette/sdk` is the same command behind JavaScript methods.

**The app is the source of truth.** `cassette help` prints every command the installed app takes
and `cassette operations` prints them as JSON. When they disagree with this skill, they win. A
command this skill names that the app lacks means the app needs an update.

## Rules that hold for every version

1. **Read before you write.** A write names the version it was authored on (`base.documentVersion`,
   from `timeline read`). Never reuse a version from memory.
2. **Check, then write.** `timeline check` judges a write exactly as `timeline write` would and
   commits nothing. Fix what its `diagnostics` name, then write.
3. **A write lands whole or not at all.** After a refusal nothing changed.
4. **Route on the exit status and the typed fields**, never on prose: 0 done, 1 refused by Cassette
   (the JSON says why), 2 the command could not be read (stderr says what it takes).
5. **You cannot undo.** Moving the history is the user's alone, in Cassette. To take something back,
   write the change that reverses it, or ask the user to undo in Cassette.
6. **Export only when asked.**

## What to do with a refusal

| The JSON says | What happened | Do this |
| --- | --- | --- |
| `status: "stale_base"` | The timeline moved since you read it: the user edited it in Cassette. | Read again, redo your change on what is there now, write again. Keep what the user changed. |
| `code: "project_timeline_locked"` | Cassette's agent is working on the project. | Wait and send the same write again. Do not edit around it. |
| `status: "rejected"` with `diagnostics` | A rule refused the change. | Read each diagnostic's `code`, `message` and `path`; change the write. |
| a diagnostic `PROTECTED_SHOT_CHANGED` | The user protected that shot from automated edits. | Leave the shot alone and tell the user. Never clear `protectedFromAgent`. |
| `status: "invalid_request"` with `issues` | The write is not shaped as a write. | Read `timeline schema` for that kind of entity. |
| `code: "not_allowed"` | The user did not let this program use the project. | Stop. It is their choice; they can change it in Cassette's Settings › Advanced. |
| `code: "project_not_found"` | No project by that id on this computer. | `cassette projects list`. |

The first time a program names a project, Cassette asks the user whether it may use that
project, and the command waits for the answer. Tell the user to look for Cassette's question.

## The loop

```bash
cassette projects list                                   # ids of the projects Cassette keeps here
cassette projects create --title "Trip"                  # or make one; the user is asked first
cassette media import <project> /abs/a.mov /abs/b.wav    # files stay where they are; each answers a media id
cassette media list <project> --kind video               # the library: ids, names, durations
cassette timeline read <project>                         # the document and meta.version
cassette timeline schema <project> --entity clip --type video   # what a change of that kind holds
cassette timeline check <project> < write.json           # judged, not committed
cassette timeline write <project> < write.json           # committed as one step of the history
```

Only files the user named or that sit in the workspace are imported; never search the
filesystem for media. Paths may be relative to the folder the command runs in.

## A write

```json
{
  "base": {"projectId": "<project>", "documentVersion": 4},
  "reason": "Rough cut",
  "changes": [
    {"op": "create", "entity": "clip", "type": "video",
     "value": {"durationInFrames": 60, "source": {"kind": "media-file", "mediaFileId": "<media id>"},
               "sourceWindow": {"startUs": 1000000, "endUs": 3000000}},
     "placement": {"kind": "storyline", "at": "end"}},
    {"op": "create", "entity": "clip", "type": "audio",
     "value": {"durationInFrames": 60, "source": {"kind": "media-file", "mediaFileId": "<media id>"}},
     "placement": {"kind": "storyline", "after": {"createdAt": 0}}},
    {"op": "create", "entity": "clip", "type": "text",
     "value": {"durationInFrames": 45, "source": {"kind": "text", "text": "TURKEY"},
               "connection": {"kind": "pinned", "sequenceId": "<sequence id>", "startFrame": 0, "lane": 1}}}
  ]
}
```

- `op` is `create`, `update` or `delete`; `entity` is `sequence`, `clip`, `transition`, `effect`,
  `annotation`, `motionDesign` or `colorLut`; a clip change names its `type`.
- A create writes `value`; an update names its `target` and writes `set`; a delete names its `target`:
  `{"op": "update", "entity": "clip", "type": "video", "target": "<clip id>", "set": {"durationInFrames": 30}}`,
  `{"op": "delete", "entity": "clip", "target": "<clip id>"}`.
- The fields of `value` and `set` are the fields the entity has in the document `timeline read`
  prints. `timeline schema` lists them for one kind, with their types and allowed values.
- A storyline clip states where it goes in `placement`: `{"kind": "storyline", "at": "start" | "end"}`,
  `{"kind": "storyline", "after": <clip>}` or `{"kind": "storyline", "before": <clip>}`. The same
  `placement` on an update moves the clip. Clips after it close up or make room by themselves.
- A clip off the storyline (a title, music under the picture) states a `connection` in its `value`
  instead: `pinned` to a frame of the sequence, or `anchored` to a storyline clip
  (`{"kind": "anchored", "anchorClipId": "<clip id>", "offsetFrames": 0, "lane": 1}`) so that it
  moves with that clip. Lanes above the storyline are positive, below it negative.
- A change names an entity by its id, or, for one an earlier change of the same write creates,
  by `{"createdAt": <index of that change>}`. You never choose ids.
- Timeline times are frames of the sequence (its `timebase` is frames per second as `num/den`);
  times in a file are microseconds (`startUs`, `endUs`).

## Finding material

- `cassette media transcript <project> <media id>` prints what was said in a file, each utterance
  with its start and end in microseconds and its speaker.
- `cassette media matches <project>` with `{"text": "...", "regex": true}` on its input lists
  **every** record that holds the text. Speech comes with what was said; a match in a description of
  a shot names only the file and the stretch.
- `cassette media search <project>` with `{"query": "..."}` gives what each kind of search finds, by
  meaning, by words and by picture, each in its own order. Nothing ranks them together: you decide.
- `cassette timeline occurrences <project> <media id>` says where a file already plays, so you can
  leave out what is used.
- Every answer is JSON: filter and join them with the tools you already have (`jq`, `rg`).

## Looking at the result

- `cassette timeline range <project> --start-frame 0 --end-frame 300` lists what plays there;
  `cassette timeline frame <project> --frame 120` says which layers paint and sound at one frame.
- `cassette timeline frames <project>` with `{"frames": [0, 120]}` on its input draws those frames as
  the export would and answers the path of each JPEG. Look at them before you tell the user a cut
  is done.
- `cassette timeline changes <project> --from <version>` says what changed since a version, which
  is how you see what the user did in Cassette between your writes.

## Exporting

`cassette export start <project>` with `{}` (an MP4 of the whole sequence) or `{"fileName": "Cut.mp4"}`
on its input starts a render in the app and answers a `jobId`; `cassette export status <project> <jobId>`
follows it. When `status` is `done`, `saved.file` is the file. Use that path; never invent one.

## When the command is missing or silent

- **`cassette: command not found`**: the Cassette desktop app adds the command to `~/.local/bin`
  each time it starts. Tell the user to install or update Cassette from
  https://trycassette.online/download, open it once, and have `~/.local/bin` on their `PATH`.
- **It says Cassette is not running**: the command starts an installed Cassette by itself; for a
  build that is not installed, ask the user to open it.
- **A file is refused with `signed_out`**: the user signs in to the Cassette app; never ask for a
  code or a password.
