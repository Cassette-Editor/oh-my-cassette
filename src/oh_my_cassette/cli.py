"""`oh-my-cassette`, retired: Cassette's MCP tools now come from the Cassette desktop app.

Hosts run the app's own `cassette-mcp` command directly (the plugin manifests in this repository do), because the app
admits the program that starts it, and a relay in between would be admitted in the host's place. Each start of the app
links `~/.local/bin/cassette-mcp` to its launcher, wherever the app is installed. This package stays on PyPI so a host
still configured with `uvx oh-my-cassette` tells its user what changed. It keeps no sign-in: signing in to Cassette,
and out, happens in the app.
"""

from __future__ import annotations

import argparse
import shutil
import sys
from pathlib import Path
from typing import Any

from oh_my_cassette import __version__

STATUS_TOOL = "cassette_bridge_status"
INSTALL_URL = "https://github.com/Cassette-Editor/oh-my-cassette#install"
DOWNLOAD_URL = "https://trycassette.online/download"
COMMAND = "cassette-mcp"


def launcher() -> Path | None:
    """The app's command where hosts find it, on the PATH."""
    found = shutil.which(COMMAND)
    return Path(found) if found else None


def moved_message() -> str:
    where = (
        f"Point this MCP host at the `{COMMAND}` command instead of `uvx oh-my-cassette`, or update the oh-my-cassette "
        "plugin"
        if launcher()
        else f"Install or update the Cassette desktop app ({DOWNLOAD_URL}) and open it once, which adds the `{COMMAND}` "
        f"command to ~/.local/bin; then update the oh-my-cassette plugin, or point this MCP host at `{COMMAND}` instead "
        "of `uvx oh-my-cassette`"
    )
    return (
        "Cassette's tools now come from the Cassette desktop app 0.4.0 or later, on a Mac or Linux, not from "
        f"oh-my-cassette, whose cloud service was retired. {where} ({INSTALL_URL}). Cassette asks once whether this "
        "host may use its tools, as the account signed in to the app; the sign-in earlier versions of oh-my-cassette "
        "saved is no longer used."
    )


def _status() -> dict[str, Any]:
    found = launcher()
    return {
        "connected": False,
        "error_code": "bridge.moved",
        "error": moved_message(),
        "launcher": str(found) if found else None,
        "bridge_version": __version__,
    }


def serve() -> None:
    """A stdio MCP server whose one tool, named as earlier versions named their status tool, says what changed."""
    import anyio
    import mcp_types as types
    from mcp.server import Server
    from mcp.server.stdio import stdio_server

    async def list_tools(_ctx: Any, _params: Any) -> types.ListToolsResult:
        return types.ListToolsResult(
            tools=[
                types.Tool(
                    name=STATUS_TOOL,
                    title="Cassette connection status",
                    description="Says where Cassette's tools come from now and how to connect to them.",
                    input_schema={"type": "object", "properties": {}},
                    annotations=types.ToolAnnotations(title="Connection status", read_only_hint=True),
                )
            ]
        )

    async def call_tool(_ctx: Any, params: types.CallToolRequestParams) -> types.CallToolResult:
        if params.name != STATUS_TOOL:
            return types.CallToolResult(
                content=[types.TextContent(type="text", text=moved_message())], is_error=True
            )
        status = _status()
        return types.CallToolResult(
            content=[types.TextContent(type="text", text=status["error"])], structured_content=status
        )

    server = Server(
        "oh-my-cassette",
        version=__version__,
        title="Oh My Cassette",
        instructions=f"{moved_message()} Call {STATUS_TOOL} once and tell the user what it says.",
        website_url="https://github.com/Cassette-Editor/oh-my-cassette",
        on_list_tools=list_tools,
        on_call_tool=call_tool,
    )

    async def run() -> None:
        async with stdio_server() as (read_stream, write_stream):
            await server.run(read_stream, write_stream, server.create_initialization_options())

    anyio.run(run)


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(
        prog="oh-my-cassette",
        description="Retired: Cassette's MCP tools now come from the Cassette desktop app. Run with no command to serve a "
        "status tool that says so.",
    )
    parser.add_argument("-V", "--version", action="version", version=f"oh-my-cassette {__version__}")
    commands = parser.add_subparsers(dest="command")
    commands.add_parser("serve", help="serve the status tool over stdio (the default)")
    for retired in ("login", "logout", "status", "key", "check"):
        commands.add_parser(retired, help=argparse.SUPPRESS, add_help=False)
    args, _ = parser.parse_known_args(argv)
    if args.command in (None, "serve"):
        serve()
        return
    print(moved_message(), file=sys.stderr)
    sys.exit(1)


if __name__ == "__main__":
    main()
