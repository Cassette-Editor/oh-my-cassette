---
title: Oh My Cassette
---

Oh My Cassette connects your coding agent — [Claude Code](https://claude.com/claude-code),
[Codex](https://github.com/openai/codex), [OpenCode](https://opencode.ai) or
[Hermes Agent](https://github.com/nousresearch/hermes-agent) — to the Cassette editing agent through
the [Cassette desktop app](https://trycassette.online/download). The app serves the editing tools on
your computer; the plugin registers its `cassette-mcp` command with your agent and adds a skill. Your agent passes
your words through, Cassette edits, and each change opens in Cassette.

## Install

```bash
# Claude Code
claude plugin marketplace add Cassette-Editor/oh-my-cassette
claude plugin install oh-my-cassette@cassette-editor
```

```bash
# Codex
codex plugin marketplace add https://github.com/Cassette-Editor/oh-my-cassette.git
codex plugin add oh-my-cassette@cassette-editor
```

Requires the Cassette desktop app 0.4.0 or later on a Mac or Linux, signed in to your Cassette account
and opened once, which adds `cassette-mcp` to `~/.local/bin` (keep that folder on your `PATH`). The
first time your agent uses the tools, Cassette asks whether it may. Other hosts and every option are in the
[README](https://github.com/Cassette-Editor/oh-my-cassette#readme).

## Documentation

- [README](https://github.com/Cassette-Editor/oh-my-cassette#readme) — install, configuration, how a turn looks
- [中文说明](https://github.com/Cassette-Editor/oh-my-cassette/blob/main/README.zh-cn.md)
- [Changelog](https://github.com/Cassette-Editor/oh-my-cassette/blob/main/CHANGELOG.md)
- [Security](https://github.com/Cassette-Editor/oh-my-cassette/blob/main/SECURITY.md) — trust boundaries and reporting
- [Privacy](privacy.md) — what the plugin does with your data (nothing of its own), and how to remove what earlier versions saved
- [Terms of use](terms.md) — the MIT licence in plain language, and where this plugin ends and Cassette begins
