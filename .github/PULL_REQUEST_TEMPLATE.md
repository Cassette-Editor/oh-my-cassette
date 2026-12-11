<!--
PR titles are the squash-commit message and Release Please reads them, so the
title itself must be a conventional commit line:
  feat: …   fix: …   docs: …   ci: …   chore: …   test: …   refactor: …
  feat!: … or a BREAKING CHANGE: footer for breaking changes
-->

## What and why

<!-- One or two sentences. Link the issue if there is one. -->

## Verification

<!--
Paste the commands you ran and what came back, not just "tests pass".
-->

- **Hosts tested:** <!-- Claude Code / Codex / OpenCode / Hermes -->
- **Service:** <!-- local stack + MCP service / deployed / reference service only -->

```
# commands run + relevant output
```

## Checklist

- [ ] PR title is a conventional commit line
- [ ] `uv run ruff check .` and `uv run ruff format --check .` pass
- [ ] `uv run pytest -q -rs` passes locally
- [ ] CI stays deterministic and credential-free — no real backend calls, no secrets in fixtures or the PR body
- [ ] The `cassette-mcp` command changed in `.mcp.json`, `.codex-plugin/plugin.json` and `opencode.json` together, if it changed
- [ ] Both skill copies updated together (`skills/` and `.agents/skills/`) if the skill changed
- [ ] `README.md` and `README.zh-cn.md` kept as matching counterparts, if docs changed
- [ ] No media, exports, or `.env` committed

## Scope note

The tools and the editing engine — shot selection, pacing, rendering — live in the Cassette desktop app and
the Cassette cloud, not this repository. Changes to *how the AI edits* or to the tools can't be merged
here; this repo covers the plugin's manifests, the skill and host integrations. See [SUPPORT.md](../blob/main/SUPPORT.md).
