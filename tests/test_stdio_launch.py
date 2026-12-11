"""The retired PyPI entry point, started the way hosts start it."""

from __future__ import annotations

import os
import subprocess
import sys

import pytest
from mcp.client import Client
from mcp.client.stdio import StdioServerParameters

from oh_my_cassette import __version__, cli

pytestmark = pytest.mark.anyio


def entry_point(tmp_path) -> StdioServerParameters:
    env = {key: value for key, value in os.environ.items() if not key.startswith("CASSETTE_")}
    return StdioServerParameters(
        command=sys.executable, args=["-m", "oh_my_cassette"], env=env, cwd=str(tmp_path)
    )


async def test_the_entry_point_lists_only_a_status_tool_that_says_where_the_tools_went(tmp_path):
    async with Client(entry_point(tmp_path)) as host:
        assert "Cassette desktop app" in host.instructions and cli.STATUS_TOOL in host.instructions
        assert [tool.name for tool in (await host.list_tools()).tools] == [cli.STATUS_TOOL]
        status = await host.call_tool(cli.STATUS_TOOL, {})
        assert status.structured_content["connected"] is False
        assert status.structured_content["error_code"] == "bridge.moved"
        assert status.structured_content["bridge_version"] == __version__
        assert "Cassette desktop app 0.4.0 or later" in status.structured_content["error"]
        assert "signed in to the app" in status.structured_content["error"]
        assert "logout" not in status.structured_content["error"]


def test_version_flag():
    result = subprocess.run(
        [sys.executable, "-m", "oh_my_cassette", "--version"], capture_output=True, text=True, timeout=30
    )
    assert result.returncode == 0 and result.stdout.strip() == f"oh-my-cassette {__version__}"


@pytest.mark.parametrize(
    "command",
    [["login"], ["login", "--no-browser"], ["logout"], ["status"], ["key", "set"], ["check", "--upload"]],
)
def test_retired_commands_say_what_changed_and_touch_no_sign_in(command, tmp_path):
    """Signing in and out is the Cassette app's: not even an earlier version's saved sign-in is touched."""
    saved = tmp_path / ".config/oh-my-cassette/connection.json"
    saved.parent.mkdir(parents=True)
    saved.write_text("{}")
    env = {**os.environ, "HOME": str(tmp_path)}
    result = subprocess.run(
        [sys.executable, "-m", "oh_my_cassette", *command],
        capture_output=True,
        text=True,
        timeout=30,
        env=env,
    )
    assert result.returncode == 1 and "Cassette desktop app" in result.stderr
    assert saved.read_text() == "{}"
