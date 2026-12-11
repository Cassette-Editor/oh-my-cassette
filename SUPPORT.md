# Support

## What this repository is

Oh My Cassette is the **plugin**: host manifests that register the Cassette desktop app's
`cassette-mcp` command with your agent, plus a skill. It has no program of its own between your agent and Cassette.

The **tools and the editing engine are Cassette's**. The [Cassette desktop app](https://trycassette.online/download)
serves the tools on your computer, and the Cassette agent behind it watches your footage, edits the timeline
and renders. Neither is in this repository.

That split decides where a given problem can be solved, so it is worth knowing before you file.

## Where to take what

| Your situation | Where to go |
|---|---|
| The plugin won't install, the `cassette` server won't start, the skill misleads the agent | [Open a plugin bug](https://github.com/Cassette-Editor/oh-my-cassette/issues/new?template=bug.yml) |
| The plugin should do something it doesn't — a host, better guidance | [Open a feature request](https://github.com/Cassette-Editor/oh-my-cassette/issues/new?template=feature.yml) |
| Docs are wrong, missing, or confusing | [Open a docs issue](https://github.com/Cassette-Editor/oh-my-cassette/issues/new?template=docs.yml) — or send a PR |
| A tool errors, a file won't import, an export fails, Cassette's question about a program | The Cassette app; ask in [Discussions](https://github.com/Cassette-Editor/oh-my-cassette/discussions) if unsure |
| The edit came back bad — wrong shots, odd pacing, the agent misread the request | [Discussions](https://github.com/Cassette-Editor/oh-my-cassette/discussions) |
| Cassette account, access, or billing | [Cassette](https://trycassette.online) |
| A question, an idea, or a cut you want to show off | [Discussions](https://github.com/Cassette-Editor/oh-my-cassette/discussions) or [Discord](https://discord.gg/qd9NY4k8d7) |
| A security vulnerability | [Private vulnerability report](https://github.com/Cassette-Editor/oh-my-cassette/security/advisories/new) — see [SECURITY.md](https://github.com/Cassette-Editor/oh-my-cassette/blob/main/SECURITY.md) |

Not sure which side a problem is on? Ask in Discussions. Guessing wrong costs you nothing and we
would rather route it than have you not report it.

## Before you file a bug

Include these, none of which contain credentials:

- the version of the Cassette app (About Cassette) and of the plugin, and whether it runs on a Mac or Linux;
- the host (Claude Code, Codex, OpenCode, Hermes) and its version;
- what the host says about the `cassette` server (`claude mcp list`, `/mcp`, or the host's log), and
  for a server that does not start, the line it printed on stderr and what `command -v cassette-mcp` prints;
- the tool call and the full JSON result it returned (on failure, its error code).

The skill ([skills/cassette-video-edit/SKILL.md](./skills/cassette-video-edit/SKILL.md)) lists the
connection problems an agent can meet and what each means.
