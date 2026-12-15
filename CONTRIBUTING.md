# Contributing to Oh My Cassette

Thanks for helping. This repository is a plugin: host manifests that register the Cassette desktop
app's own `cassette-mcp` command, and skills that are each copied to two places. `sdk/` is `@cassette/sdk`,
a client of the app's `cassette` command that holds no editing logic; `sdk/operations.json` is what
`cassette operations` printed, replaced whole when the app's commands change. The tools are Cassette's and live
in the app, so the skill names none of them. A small Python package (`src/oh_my_cassette`) stays on
PyPI only for hosts still configured with the retired `uvx oh-my-cassette`; it keeps no sign-in.

## Conventional commits

Release Please derives versions and changelog entries from commits on `main`:

- `feat: …` — user-visible feature;
- `fix: …` — bug fix;
- `feat!: …` or a `BREAKING CHANGE:` footer — breaking change;
- `docs: …`, `ci: …`, `chore: …`, `test: …`, and `refactor: …` — no release bump by themselves
  (`release-please-config.json` hides them from the changelog).

PRs are squash-merged using the PR title, so the title must itself be a conventional commit line.
Branch from `main` and target `main`; a PR merges once the `ci-ok` check is green. The `release`
branch is frozen at 0.5.0 for 0.4 installs and takes no commits (see [RELEASING.md](RELEASING.md)).

By contributing you agree that your contribution is licensed under the MIT License of this
repository.

## Development setup

```bash
uv sync --group dev          # creates .venv with the package, pytest and ruff
uv run pytest -q -rs
uv run ruff check .
uv run ruff format .
```

Try the plugin from the checkout in Claude Code (it needs the Cassette app 0.4.0 or later on this
computer, opened once, with `~/.local/bin` on your `PATH`).
The marketplace on `main` installs the release tag from GitHub, so point a copy of it at the checkout:

```bash
copy="$(mktemp -d)/oh-my-cassette" && cp -R . "$copy"
jq '.plugins[0].source = "./"' .claude-plugin/marketplace.json > "$copy/.claude-plugin/marketplace.json"
claude plugin marketplace add "$copy" && claude plugin install oh-my-cassette@cassette-editor
```

## Tests

- `tests/test_launcher.py` checks that the retired entry point finds `cassette-mcp` on the `PATH`, as
  the app links it, and says how to get it when it is missing.
- `tests/test_manifests.py` checks that every host manifest runs `cassette-mcp` by name with nothing in
  between, the host timeouts and environment, the version fields and tags, and that both skill copies are identical and name no
  Cassette tool.
- `tests/test_stdio_launch.py` starts the retired PyPI entry point the way hosts do and checks its
  status tool, and that its retired commands touch no saved sign-in.

CI runs lint and the suite across Linux (Python 3.11, 3.13 and 3.14), macOS and Windows, builds the wheel
and starts it once with `uvx`; the `ci-ok` job sums them up. Keep it credential-free and deterministic.

## Changing how hosts start the tools

`.mcp.json`, `.codex-plugin/plugin.json` and `opencode.json` each run the command `cassette-mcp`, which
the app links into `~/.local/bin` wherever it is installed; change all three together (the tests
compare them). Keep the host starting it directly: no shell, wrapper or interpreter in between, so that
the launcher's parent stays the host, the program Cassette asks about. Update `README.md` and `README.zh-cn.md`
together, and both skill copies (`skills/cassette-video-edit/SKILL.md` and
`.agents/skills/cassette-video-edit/SKILL.md`).

## What not to commit

`.venv`, real tokens or passwords, and media.
