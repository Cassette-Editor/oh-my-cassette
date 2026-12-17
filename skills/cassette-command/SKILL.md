---
name: cassette-command
license: MIT
description: Edit a Cassette project's timeline yourself with the Cassette desktop app's `cassette` command or the `@cassette/sdk` package, reading the timeline, writing exact changes, importing files, reading transcripts and exporting, without Cassette's editing agent. Use only when the user asks you to script or automate edits, to use the cassette command or SDK, or to make the edits yourself. For an ordinary editing request ("trim the intro", "add subtitles", "make a 30-second cut") use cassette-video-edit, which asks Cassette's agent.
---

# Scripted edits in Cassette

Use `cassette operations` to discover the installed app’s public actions, argument names and results. The app validates every change. Keep related calls in a single Node process with `@cassette/sdk` where possible.

1. Start with `app.projects.choose({permissions: ['timeline.write']})` or `cassette projects choose --permissions timeline.write`. A fresh process sees an empty list. Only create a project when requested. Respect cancellation and refusal. Settings › Advanced can revoke access.
2. Read `timeline.read()` for the current revision and sequence summaries. Use `timeline.range({startFrame, endFrame})` to inspect clips. Timeline intervals are in frames, source intervals in microseconds, both excluding the end. Check `timeline.schema()` for available inputs.
3. Create `timeline.edit({revision, label})`. Calls such as `addMedia`, `addGap`, `addText` and `split` return local references usable later in the batch. Place text on a connected lane. A split takes an absolute timeline frame and returns its right half.
4. Check the whole batch and then commit it once. With the CLI send the same JSON to `cassette timeline check PROJECT` and `cassette timeline write PROJECT --write-id UUID`. For example, use this on an empty timeline whose current revision is 0.

```json
{"revision":0,"label":"Opening","edits":[{"action":"addGap","durationFrames":90},{"action":"addText","text":"First light","durationFrames":60,"position":{"anchor":{"edit":0},"offsetFrames":0,"lane":1}}]}
```

Inspect typed results. On `commit_unknown`, retry the identical request with its original write ID. On `stale_base`, read the affected range again and reconsider the edit. On `project_timeline_locked`, wait for the Agent to finish. Respect `PROTECTED_SHOT_CHANGED`. The user alone can move history.

Ask for media content only when needed. Check every file in an import result, including partial failures. Page through libraries and transcripts. Render only when asked, bind the export to the chosen revision and follow the job in the same process. The desktop app handles sign-in and approval.
