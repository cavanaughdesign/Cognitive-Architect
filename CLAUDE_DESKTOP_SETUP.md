# Claude Desktop setup

Cognitive Architect and Postcog connect to Claude Desktop as local stdio servers. The templates use placeholder paths and credentials for a Windows installation.

- Use the minimal template for Cognitive Architect alone. [claude-desktop-minimal.json](claude-desktop-minimal.json)
- Use the combined template for Cognitive Architect and Postcog. Postcog delegates to Cognitive Architect through a dedicated local profile. [claude-desktop-config.json](claude-desktop-config.json)

## Install

From the repository root, install and build Cognitive Architect. Run the last two commands if you plan to enable Postcog.

```sh
npm ci
npm run build
npm ci --prefix postcog-agent
npm run build --prefix postcog-agent
```

Open Claude Desktop settings, go to **Developer**, and select **Edit Config**. The JSON file is at `%APPDATA%\Claude\claude_desktop_config.json` on Windows and `~/Library/Application Support/Claude/claude_desktop_config.json` on macOS. Merge the selected entries into the existing `mcpServers` object. Replace the `command` and launcher paths with absolute paths to Node and `scripts/claude-desktop-stdio.mjs` on your machine. Fully quit and reopen Claude Desktop to load the entries. [MCP SDK host configuration and troubleshooting](https://py.sdk.modelcontextprotocol.io/get-started/real-host/#claude-desktop)

## Environment and storage

The launcher sets the working directory before loading each server. Cognitive Architect reads the root `.env` and uses `GEMINI_API_KEY` for reviews and `CONTEXT7_API_KEY` for optional documentation lookups. Postcog reads `postcog-agent/.env` and uses `OPENROUTER_API_KEY` for chat and sampling. Copy credentials only into your local environment or the app's local config. If the environment supplies a credential, remove its placeholder from Claude Desktop's copied `env` object so the host can pass through the existing value. The launcher clears sample strings before loading `.env`. [Cognitive Architect environment example](.env.example) · [Postcog environment example](postcog-agent/.env.example)

Cognitive Architect uses stdio from these entries, including when its `.env` also contains HTTP settings. Direct and delegated Cognitive Architect launches use the same project working directory, so they share the default SQLite store and review ownership. The templates disable optional Precog, Minority Report, and peer networking at startup. Set `POSTCOG_CONFIG_PATH` in the Postcog entry to use a different downstream configuration.

## Verify the connection

Check that **Cognitive Architect** appears among the available MCP servers and exposes `architecture_review_job`. You can use that tool to start, read, answer, or cancel a review on hosts that use the legacy protocol. With the combined template, Postcog also exposes `cognitive-architect:architecture_review_job`. [MCP v2 workflow guide](docs/MCP_V2_SETUP.md)

On Windows, look in `%APPDATA%\Claude\logs` for `mcp-server-cognitive-architect.log` and `mcp-server-postcog-agent.log` if a server fails to start. Confirm the Node and launcher paths match the local installation and the build commands have completed.

For a public HTTPS deployment, configure a custom connector in Claude using the hosted `/mcp` URL and its authorization header. Verify that the client negotiates MCP `2026-07-28` with the endpoint. [Claude remote connector setup](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp)
