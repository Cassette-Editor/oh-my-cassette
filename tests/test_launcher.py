"""The retired entry point finds the app's command where hosts find it: by name, on the PATH."""

from __future__ import annotations

import os

import pytest

from oh_my_cassette import cli

posix_only = pytest.mark.skipif(os.name != "posix", reason="the app links its command on a Mac and Linux")


@posix_only
def test_the_command_is_found_on_the_path(tmp_path, monkeypatch):
    target = tmp_path / "Cassette" / "mcp" / cli.COMMAND
    target.parent.mkdir(parents=True)
    target.write_text("#!/bin/sh\n", "utf-8")
    target.chmod(0o755)
    bin_dir = tmp_path / "bin"
    bin_dir.mkdir()
    # As the app links it: ~/.local/bin/cassette-mcp to the launcher's copy beside the app's socket.
    (bin_dir / cli.COMMAND).symlink_to(target)
    monkeypatch.setenv("PATH", str(bin_dir))
    assert cli.launcher() == bin_dir / cli.COMMAND
    assert "Point this MCP host at the `cassette-mcp` command" in cli.moved_message()


def test_without_the_command_the_message_says_how_to_get_it(tmp_path, monkeypatch):
    monkeypatch.setenv("PATH", str(tmp_path))
    assert cli.launcher() is None
    message = cli.moved_message()
    assert "Cassette desktop app 0.4.0 or later" in message and "open it once" in message
    assert "~/.local/bin" in message
