# Installing Oh My Cassette (for AI agents)

Oh My Cassette registers the Cassette desktop app's own MCP command, `cassette-mcp`, with the host and
adds a skill. The tools
come from the app, so there is nothing to build, and no Python or uv is needed.

## Prerequisites

- The Cassette desktop app 0.4.0 or later (https://trycassette.online/download) on a Mac (Apple
  silicon, macOS 15 or later) or Linux, signed in to the user's Cassette account.
- Each start of the app links `~/.local/bin/cassette-mcp` to its launcher, wherever the app is
  installed. Check that the host's shell finds it: `command -v cassette-mcp`. If it prints nothing,
  ask the user to open Cassette once, and to add `~/.local/bin` to their `PATH` if it is not there.

## Claude Code

```bash
claude plugin marketplace add Cassette-Editor/oh-my-cassette
claude plugin install oh-my-cassette@cassette-editor
```

If the user used Cassette's "Connect to Claude Code and Codex…" menu before installing the plugin,
remove its entry so the tools are not listed twice: `claude mcp remove --scope user cassette`.
Health check: `claude mcp list` shows `plugin:oh-my-cassette:cassette: … - ✓ Connected`. The first
connection waits for the user to allow Claude Code in Cassette's question, which can outlast Claude
Code's 30-second startup limit: once the user answers, reconnect with `/mcp` (or start Claude Code with
`MCP_TIMEOUT=90000`). Starting Cassette when it is not running takes a few seconds.

## Codex

```bash
codex plugin marketplace add https://github.com/Cassette-Editor/oh-my-cassette.git
codex plugin add oh-my-cassette@cassette-editor
```

The plugin passes `CASSETTE_DESKTOP_DATA` through from the shell. If the user used Cassette's Connect
menu before installing the plugin, remove its entry: `codex mcp remove cassette`.

## OpenCode

Add an `mcp.cassette` block to the user's `opencode.json` with `"type": "local"`,
`"command": ["cassette-mcp"]` and
`"timeout": 600000`, then copy `skills/cassette-video-edit/SKILL.md` to
`~/.config/opencode/skills/cassette-video-edit/SKILL.md`.

## Hermes

```bash
hermes mcp add cassette --command cassette-mcp
```

Copy `skills/cassette-video-edit/SKILL.md` to `~/.hermes/skills/cassette-video-edit/SKILL.md` and set
`mcp_servers.cassette.timeout: 600` in `~/.hermes/config.yaml`.

## Any other host

Start `cassette-mcp` directly (stdio, no arguments; the full path `~/.local/bin/cassette-mcp`, written
out, for a host that does not search the `PATH`), never through a wrapper: Cassette admits the program
that starts it. Tool timeout: 600 seconds (600000 ms where the host counts milliseconds); every call
waits a bounded time and longer work answers `running` or `processing` and continues on the next call.

## Verify

In the host, the tool list should show Cassette's tools. A server that fails to start printed why on
stderr, or the host could not find `cassette-mcp`: usually the Cassette app is missing, older than
0.4.0 or not yet opened, or `~/.local/bin` is not on the host's `PATH`. An error saying Cassette did
not let the host use it means the user refused it; they can change that in Cassette's Settings ›
Advanced. A tool that answers `unauthorized` with a message saying Cassette is signed out means the
user must sign in to the Cassette app, in the app: the plugin keeps no sign-in of its own.

## Upgrading from 0.7 or earlier

Replace `uvx oh-my-cassette==…` in the host configuration with `cassette-mcp` (or update the plugin).
Nothing in oh-my-cassette signs in any more; the user signs in and out in the Cassette app. The sign-in
earlier versions saved (keyring services `oh-my-cassette.oauth` and `oh-my-cassette.provider-key`,
and `~/.config/oh-my-cassette`) is no longer honored; the README's upgrade section shows how to delete
it. The old `CASSETTE_*` variables, ffmpeg and `cassette-exports/` are no longer used.

## Uninstalling

Remove the server from the host (`claude plugin uninstall oh-my-cassette@cassette-editor`,
`codex plugin remove oh-my-cassette`, delete the `opencode.json` block, `hermes mcp remove cassette`)
and the skill copies you made. Cassette keeps its own list of the programs the user answered for, for
the computer rather than for one account; the user removes one in Cassette's Settings › Advanced.
