---
title: Privacy
---

# Privacy notice — Oh My Cassette plugin

_Last reviewed: 2026-12-11, for the release that moved to the Cassette desktop app. This file is versioned;
`git log docs/privacy.md` is the change history._

This notice covers the **Oh My Cassette plugin** — the host manifests and the skill in
[this repository](https://github.com/Cassette-Editor/oh-my-cassette), and the retired
`oh-my-cassette` package on PyPI.

[Cassette](https://trycassette.online) and its **desktop app** are separate products that do the
editing. This notice does not speak for them. What the tools read, send and keep is governed by your
agreement with Cassette.

## The short version

The plugin has no program of its own that handles your data. It tells your agent to run the Cassette
desktop app's `cassette-mcp` command, which the app links into `~/.local/bin`, and it gives your agent a
skill to read. From then on your agent talks to the Cassette app directly. The plugin contains **no telemetry, no
analytics, no crash reporting and no update check**, opens no port and makes no network request.

## What the Cassette app does

Your agent's tool calls go to the app over a Unix socket only your user can open. The first time a
program uses them, Cassette asks you whether it may, and remembers your answer, a refusal too. The app runs the tools
as the account signed in to it: an import hands the absolute paths your agent names to the project's
window, which imports those files where they lie; an export is saved in Cassette's export folder; and
what the editing agent needs goes to the Cassette cloud. For what Cassette reads, sends and keeps, ask
Cassette.

## The retired PyPI package

Versions up to 0.7 were a bridge that signed in to a Cassette MCP service in the cloud, uploaded the
files a call named and downloaded exports. Cassette retired that service. The `oh-my-cassette` package
on PyPI now only serves one status tool over stdio that says the tools moved to the Cassette app — it
reads nothing, keeps no sign-in and connects nowhere. You sign in and out in the Cassette app.

The sign-in an earlier version saved on this computer is no longer honored. It sits in your keyring
(services `oh-my-cassette.oauth` and `oh-my-cassette.provider-key`, which held the OAuth grant and any
OpenAI key you saved) and in `~/.config/oh-my-cassette`.

## Your controls

| You want to | Do this |
|---|---|
| Stop an agent using Cassette | Uninstall the plugin, or remove the `cassette` server from the host |
| Withdraw or change your answer for a program | Remove it from the programs in Cassette's Settings › Advanced: it is disconnected, and Cassette asks again the next time it connects |
| Remove the sign-in an earlier version saved | Delete those keyring entries and `~/.config/oh-my-cassette` ([commands for a Mac](https://github.com/Cassette-Editor/oh-my-cassette#upgrading-from-07-or-earlier)) |
| Remove what earlier versions downloaded | Delete `cassette-exports/` in the workspaces you used, and run `uv cache clean oh-my-cassette` |

## Reporting

Report a privacy or security problem privately through
[GitHub private vulnerability reporting](https://github.com/Cassette-Editor/oh-my-cassette/security/advisories/new),
not a public issue. [`SECURITY.md`](https://github.com/Cassette-Editor/oh-my-cassette/blob/main/SECURITY.md)
documents the trust boundaries in more detail.
