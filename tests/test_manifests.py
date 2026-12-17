"""Every host manifest runs the Cassette desktop app's command the same way, versions agree, and the skill copies match."""

from __future__ import annotations

import json
import re
from pathlib import Path

import oh_my_cassette
from oh_my_cassette.cli import STATUS_TOOL

ROOT = Path(__file__).resolve().parents[1]
VERSION = oh_my_cassette.__version__
HOST_TIMEOUT_SEC = 600  # room for Cassette's bounded waits (at most 290 s a call)
COMMAND = "cassette-mcp"
# Names Cassette has used for its tools; the skill must not depend on any of them.
CASSETTE_TOOL_SAMPLES = (
    "cassette_project_open",
    "cassette_projects",
    "cassette_show",
    "cassette_import",
    "cassette_turn",
    "cassette_answer",
    "cassette_stop",
    "cassette_plan",
    "cassette_undo",
    "cassette_history",
    "cassette_export",
    "cassette_media",
    "cassette_analyze",
    "cassette_recent_work",
    "cassette_conversation",
)
DOCS = ("README.md", "README.zh-cn.md", "llms.txt", "llms-install.md", "SUPPORT.md", "SECURITY.md", "docs")


def load(path: str):
    return json.loads((ROOT / path).read_text("utf-8"))


def doc_files() -> list[Path]:
    files = [ROOT / doc for doc in DOCS if (ROOT / doc).is_file()]
    return files + [path for doc in DOCS if (ROOT / doc).is_dir() for path in (ROOT / doc).rglob("*.md")]


def test_every_host_manifest_runs_the_command_by_name():
    """The app links `cassette-mcp` on the PATH wherever it is installed; hosts run it by that name and nothing else.

    No shell, path or argument stands between the host and the launcher: the host starts it as its own child, which is
    the program Cassette asks the user about and remembers.
    """
    claude = load(".mcp.json")["mcpServers"]["cassette"]
    assert claude == {"command": COMMAND, "timeout": HOST_TIMEOUT_SEC * 1000}
    codex = load(".codex-plugin/plugin.json")["mcpServers"]["cassette"]
    assert codex["command"] == COMMAND and "args" not in codex and not codex.get("env")
    opencode = load("opencode.json")["mcp"]["cassette"]
    assert opencode["type"] == "local" and opencode["command"] == [COMMAND]
    assert opencode["timeout"] == HOST_TIMEOUT_SEC * 1000 and not opencode.get("environment")


def test_codex_passes_through_what_the_launcher_reads():
    plugin = load(".codex-plugin/plugin.json")
    assert plugin["version"] == VERSION and plugin["skills"] == "./skills/"
    server = plugin["mcpServers"]["cassette"]
    assert server["tool_timeout_sec"] == HOST_TIMEOUT_SEC
    # The launcher may start Cassette and wait for it, then for the user's answer.
    assert server["startup_timeout_sec"] >= 90
    # Which app data the launcher starts Cassette with, when it starts it.
    assert server["env_vars"] == ["CASSETTE_DESKTOP_DATA"]
    for rel in (plugin["interface"]["logo"], *plugin["interface"].get("screenshots", [])):
        assert (ROOT / rel).exists(), rel


def test_versions_and_install_tags_agree():
    pyproject = (ROOT / "pyproject.toml").read_text("utf-8")
    assert f'version = "{VERSION}"' in pyproject
    assert 'oh-my-cassette = "oh_my_cassette.cli:main"' in pyproject
    assert load(".release-please-manifest.json") == {".": VERSION}
    plugin = load(".claude-plugin/plugin.json")
    assert plugin["name"] == "oh-my-cassette" and plugin["version"] == VERSION
    assert plugin["mcpServers"] == "./.mcp.json" and not plugin.get("userConfig")
    marketplace = load(".claude-plugin/marketplace.json")["plugins"][0]
    assert marketplace["version"] == VERSION
    # Installs come from the release's tag, which cannot move, never from a branch.
    assert marketplace["source"]["ref"] == f"v{VERSION}"
    assert load(".agents/plugins/marketplace.json")["plugins"][0]["source"]["ref"] == f"v{VERSION}"


def test_every_documented_command_pins_this_release():
    for path in doc_files():
        text = path.read_text("utf-8")
        assert not re.search(r"uvx oh-my-cassette(?!==)", text), f"{path.name}: an unpinned uvx command"
        pins = set(re.findall(r"oh-my-cassette==([0-9][0-9A-Za-z.\-]*[0-9A-Za-z])", text))
        assert pins <= {VERSION}, f"{path.name} pins {pins}"
        refs = set(
            re.findall(r"raw\.githubusercontent\.com/Cassette-Editor/oh-my-cassette/([^/]+)/skills/", text)
        )
        assert refs <= {f"v{VERSION}"}, f"{path.name} downloads the skill from {refs}"


def test_no_guide_points_at_the_retired_service():
    for path in [*doc_files(), ROOT / "skills/cassette-video-edit/SKILL.md"]:
        text = path.read_text("utf-8")
        assert "mcp.trycassette.online" not in text, path.name
        # Signing in and out is the app's; the release's pin sync would also turn an old version's
        # command into this release's, which has none.
        assert not re.search(r"oh-my-cassette(==\S+)? (login|logout)\b", text), path.name
        # Links open in the Cassette app now; the web editor they used to open is gone.
        # The tools come from the app's command, wherever the app is installed, on a Mac or Linux.
        assert "CASSETTE_APP" not in text and "Contents/Resources" not in text, path.name
        assert "in a browser to watch" not in text and "in the browser through links" not in text, path.name


def test_registry_entry_names_no_package():
    server = load("server.json")
    assert server["version"] == VERSION and "packages" not in server
    assert len(server["description"]) <= 100  # the registry refuses longer ones at publish time
    paths = {
        (f["path"], f.get("jsonpath"))
        for f in load("release-please-config.json")["packages"]["."]["extra-files"]
    }
    assert paths == {
        (".codex-plugin/plugin.json", "$.version"),
        (".claude-plugin/plugin.json", "$.version"),
        (".claude-plugin/marketplace.json", "$.plugins[0].version"),
        ("server.json", "$.version"),
    }
    workflow = (ROOT / ".github/workflows/release-please.yml").read_text("utf-8")
    assert "oh-my-cassette==" in workflow  # pin sync for the docs' commands
    assert ".mcp.json" not in workflow  # the manifests carry no pin to sync or verify
    dockerfile = (ROOT / "Dockerfile").read_text("utf-8")
    assert re.search(r"^USER\s+(?!root\b)\S+", dockerfile, re.M)


def test_skill_copies_are_identical():
    canonical = ROOT / "skills/cassette-video-edit/SKILL.md"
    mirror = ROOT / ".agents/skills/cassette-video-edit/SKILL.md"
    assert canonical.read_text("utf-8") == mirror.read_text("utf-8")
    front = canonical.read_text("utf-8").split("---")[1]
    assert re.search(r"^name: cassette-video-edit$", front, re.M)


def test_the_command_skill_is_copied_and_sends_ordinary_edits_to_the_agent():
    """The skill for the app's `cassette` command is for scripted edits; an ordinary request stays the agent's."""
    canonical = ROOT / "skills/cassette-command/SKILL.md"
    assert canonical.read_text("utf-8") == (ROOT / ".agents/skills/cassette-command/SKILL.md").read_text(
        "utf-8"
    )
    front = canonical.read_text("utf-8").split("---")[1]
    assert re.search(r"^name: cassette-command$", front, re.M)
    assert "Use only when" in front and "cassette-video-edit" in front
    body = canonical.read_text("utf-8")
    # It names no MCP tool, and what the installed app's command takes outranks what it says.
    assert not re.findall(r"`(cassette_[a-z_]+)`", body)
    for topic in (
        "cassette operations",
        "stale_base",
        "project_timeline_locked",
        "PROTECTED_SHOT_CHANGED",
        "Settings › Advanced",
    ):
        assert topic in body, topic


def test_the_sdk_holds_no_logic_of_its_own():
    """The npm package is a client of the app's command: it depends on nothing and ships what the app described."""
    package = load("sdk/package.json")
    assert package["name"] == "@cassette/sdk" and not package.get("dependencies")
    assert set(package["files"]) == {
        "index.js",
        "index.d.ts",
        "contract.d.ts",
        "operations.json",
        "README.md",
    }
    names = [operation["name"] for operation in load("sdk/operations.json")["operations"]]
    assert {"projects.list", "timeline.read", "timeline.write", "timeline.check"} <= set(names)
    # Cassette's agent is reached through its MCP server, never through the command.
    assert not [name for name in names if name.startswith("agent")]


def test_skill_names_no_cassette_tool():
    """Cassette owns its tool names; the skill names only the retired package's status tool."""
    body = (ROOT / "skills/cassette-video-edit/SKILL.md").read_text("utf-8")
    assert set(re.findall(r"`(cassette_[a-z_]+)`", body)) == {STATUS_TOOL}
    for name in CASSETTE_TOOL_SAMPLES:
        assert not re.search(rf"\b{name}\b", body), name
    for topic in (
        "cassette://app/editor/p/",
        "absolute paths",
        "`unauthorized`",
        "cloud_unreachable",
        "cassette-mcp",
        "Settings › Advanced",
    ):
        assert topic in body, topic
