# Cognitive Architect MCP Server

Cognitive Architect is a Model Context Protocol (MCP) server for structured software-engineering reasoning, persistent knowledge, library research, and optional Postcog network orchestration.

Current server version: **3.0.0**

## What it provides

- Structured problem decomposition and architecture generation.
- Iterative cognitive analysis for software-development decisions.
- Persistent and semantic knowledge-base operations.
- Context7 library search and documentation retrieval.
- Optional Precog-assisted reasoning and Postcog peer orchestration.
- Native MCP prompts, completions, and read-only resources.
- Architecture reviews with structured reports, durable clarification and cancellation, and replayable completion events.
- A bundled skill for designing systems from small-team deployments to enterprise environments, with a build sequence, measurable scaling triggers, and tests for capacity and recovery. [Spec design](skills/spec-design/SKILL.md)
- A guarded internal execution layer for file, browser, network, and command operations.

The default transport is stdio. With the pinned TypeScript SDK v2 installed, the server accepts both `2026-07-28` discovery and 2025-era initialization. Diagnostics go to stderr. [MCP v2 setup and workflow](docs/MCP_V2_SETUP.md)

## Public MCP tools

The stdio transport exposes the following tools. File, browser, and command wrappers are available to authorized internal workflows.

| Tool                          | Purpose                                                                                             |
| ----------------------------- | --------------------------------------------------------------------------------------------------- |
| `cognitive_architect`         | Decompose a complex technical problem and produce a structured architecture or implementation plan. |
| `cognitive_thinking`          | Perform iterative software-engineering analysis with cognitive trace and quality context.           |
| `start_thinking`              | Run the higher-level cognitive workflow across architecture and reasoning stages.                   |
| `search_libraries`            | Search Context7 for relevant libraries and frameworks.                                              |
| `fetch_library_documentation` | Retrieve focused Context7 documentation for a library ID.                                           |
| `add_knowledge`               | Add a basic persistent knowledge entry.                                                             |
| `query_knowledge`             | Query the persistent knowledge store with optional filters.                                         |
| `add_to_knowledge_base`       | Add a structured, semantically indexed knowledge entry.                                             |
| `update_knowledge_base`       | Update an enhanced knowledge entry and refresh its semantic metadata.                               |
| `query_knowledge_base`        | Search the enhanced knowledge base using semantic similarity and filters.                           |
| `network_manager`             | Inspect and manage the optional Postcog peer network.                                               |
| `network_orchestrator`        | Coordinate tasks and workflows across Postcog peers.                                                |
| `review_architecture`         | Compare options and get a report. Uses native Tasks when the host negotiates the extension.         |
| `architecture_review_job`     | Start, poll, answer, or cancel a durable review from any supported MCP host.                        |

Network tools remain listed when the network hub is disabled, but return an unavailable/error result until the hub is enabled and initialized.

## MCP resources

The server implements both `resources/list` and `resources/read` for these advertised resources:

| URI                   | Content                            |
| --------------------- | ---------------------------------- |
| `sessions://current`  | Current cognitive session as JSON. |
| `repo://README.md`    | This README.                       |
| `repo://package.json` | Package metadata and scripts.      |

Repository resources are an explicit allowlist. Arbitrary `repo://` paths are not advertised or readable through the resource API.

## Security model

All executions pass through one authorization boundary, including internal calls made by orchestration tools.

```mermaid
flowchart LR
  A["MCP client"] --> B["Public tool allowlist"]
  B --> C["Deny and permission policy"]
  C --> D["Canonical path checks"]
  D --> E["Internal tool registry"]
```

The important controls are:

- `MCP_DENY_TOOLS` is a hard deny list and takes precedence over grants.
- `MCP_ALLOW_PATHS` limits file operations to canonical paths beneath approved roots. If unset, the process working directory is the default root.
- Symlink, junction, traversal, and nonexistent write-target paths are checked against their canonical existing ancestors.
- Protected internal tools require trusted host authorization by default.
- Permission grants are bound to the exact tool name and complete argument set. Approval for one command, URL, or path does not authorize another.
- Permission-management functions are host-side APIs, not agent-callable MCP tools.
- Direct command execution fails closed without trusted approval.

Keep `ENABLE_PERMISSION_SYSTEM=true` unless an equivalent external authorization layer is present. Disabling it allows eligible internal orchestration calls to bypass the built-in approval requirement; it does not add hidden tools to the public MCP surface.

See [Permission and tool authorization](.github/PERMISSION_SYSTEM.md) for the complete contract.

## Requirements

- Node.js 22.13 or newer.
- npm.
- Network access for Context7 lookups and Postcog discovery when those features are enabled.

Local knowledge and the stdio MCP connection can run without provider credentials. Add the credentials for the features you use.

## Installation

```bash
git clone https://github.com/cavanaughdesign/Cognitive-Architect.git
cd Cognitive-Architect
npm install
npm run build
```

For a new installation, create a local environment file from the checked-in template. For an existing `.env`, merge the settings you need into it. Settings inherited by the server process take precedence over the file.

```powershell
Copy-Item .env.example .env
```

On macOS or Linux:

```bash
cp .env.example .env
```

Never commit `.env`; it is ignored because it may contain credentials.

### Container for stdio

From the source checkout, build with `docker build -t cognitive-architect:3.0.0 .`. For a stdio MCP host, launch with `docker run --rm -i -e GEMINI_API_KEY -v cognitive-architect-state:/state cognitive-architect:3.0.0 --stdio`. The image runs as the non-root Node user and stores the review database in the named volume. Browser automation requires a browser to be provisioned separately.

## Credentials

Set credentials in the server's launch environment or in its local `.env` file. Inherited variables take precedence. The public templates contain placeholders. On a fresh setup, uncomment and replace only the entries for the features you use. [.env.example](.env.example) · [Postcog .env.example](postcog-agent/.env.example)

| Variable | When you need it | What it does | Local file |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | For architecture review reports and other Gemini-backed features | Authenticates the server's requests to Google Gemini for reasoning and embeddings. | `.env` |
| `CONTEXT7_API_KEY` | For optional Context7 lookups | Authenticates library documentation lookups used by intelligent completions. Completions skip these lookups when the key is unset. | `.env` |
| `OPENROUTER_API_KEY` | For Postcog chat, sampling, and model-based routing | Authenticates requests to OpenRouter. Postcog can delegate to configured MCP tools without it. | `postcog-agent/.env` |
| `GITHUB_TOKEN` | When enabling the GitHub downstream server from the full Postcog example | Supplies that server's `GITHUB_PERSONAL_ACCESS_TOKEN` for GitHub API access. | `postcog-agent/.env` |
| `CA_MCP_HTTP_TOKEN` | Required when `CA_MCP_HTTP_PORT` is set | Authenticates clients of `/mcp` and `/healthz`. Generate a random token of at least 32 characters and send it as `Authorization: Bearer <token>`. | `.env` |

The Claude Desktop setup uses the same credential settings. For bearer-token authentication and TLS proxy setup, see the HTTP instructions. [Claude Desktop setup](CLAUDE_DESKTOP_SETUP.md) · [Streamable HTTP setup](docs/MCP_V2_SETUP.md#streamable-http)

## Minimal local configuration

Start with a narrow workspace and disable optional background systems you do not need:

```dotenv
NODE_ENV=production
ENABLE_PERMISSION_SYSTEM=true
MCP_ALLOW_PATHS=C:\absolute\path\to\your\workspace
MCP_DRY_RUN=false

ENABLE_ENHANCED_PRECOGS=false
ENABLE_LEGACY_PRECOGS=false
ENABLE_MINORITY_REPORT=false
ENABLE_NETWORK_HUB=false
```

Use an absolute path for `MCP_ALLOW_PATHS`. Separate multiple roots with commas.

## Running the server

```bash
npm start
```

For development:

```bash
npm run dev
```

`npm run dev` watches TypeScript files. Run the compiled server separately with `npm start` when needed.

## MCP client configuration

Build the project first, then point the client at the compiled entry point. Replace the example paths with absolute paths on your machine.

```json
{
  "mcpServers": {
    "cognitive-architect": {
      "command": "node",
      "args": ["C:/absolute/path/Cognitive-Architect/dist/index.js"],
      "env": {
        "ENABLE_PERMISSION_SYSTEM": "true",
        "MCP_ALLOW_PATHS": "C:/absolute/path/to/workspace",
        "ENABLE_ENHANCED_PRECOGS": "false",
        "ENABLE_MINORITY_REPORT": "false",
        "ENABLE_NETWORK_HUB": "false"
      }
    }
  }
}
```

For Claude Desktop, use the templates that set the working directory before loading Cognitive Architect and the optional Postcog companion. [Claude Desktop setup](CLAUDE_DESKTOP_SETUP.md)

## Configuration reference

The full example is in [.env.example](.env.example). Common settings include:

| Variable                            | Default                               | Description                                         |
| ----------------------------------- | ------------------------------------- | --------------------------------------------------- |
| `MCP_DENY_TOOLS`                    | Empty                                 | Comma-separated hard deny list.                     |
| `MCP_ALLOW_PATHS`                   | Process cwd                           | Comma-separated absolute roots for file operations. |
| `MCP_DRY_RUN`                       | `false`                               | Preview supported operations without applying them. |
| `ENABLE_PERMISSION_SYSTEM`          | `true`                                | Require grants for protected internal tools.        |
| `INTERNAL_TOOLS_REQUIRE_PERMISSION` | Browser, search, batch, command tools | Override the protected internal-tool set.           |
| `PERMISSION_EXPIRY_MS`              | `3600000`                             | Lifetime of exact-argument session grants.          |
| `MCP_TOOL_TIMEOUT_MS`               | `10000`                               | Tool execution timeout in milliseconds.             |
| `MCP_TOOL_RETRIES`                  | `3`                                   | Retry count for supported operations.               |
| `MAX_FILE_SIZE`                    | `5242880`                             | Maximum bytes accepted by `read_file`.              |
| `GEMINI_TEXT_MODEL`                 | `gemini-3.6-flash` for reviews          | Gemini text model override.                         |
| `ENABLE_ENHANCED_PRECOGS`           | `true`                                | Enable enhanced Precog initialization.              |
| `ENABLE_LEGACY_PRECOGS`             | `false`                               | Enable the legacy Precog implementation.            |
| `ENABLE_MINORITY_REPORT`            | `true`                                | Enable minority-report reasoning.                   |
| `ENABLE_NETWORK_HUB`                | `true`                                | Enable the Postcog network hub.                     |
| `DISABLE_THOUGHT_LOGGING`           | `false`                               | Reduce cognitive trace logging when set to `true`.  |

### Optional admin listener

The HTTP admin listener is disabled unless `ADMIN_PORT` is set. When enabled, it binds to `127.0.0.1` by default.

```dotenv
ADMIN_PORT=3001
ADMIN_HOST=127.0.0.1
```

Available endpoints:

- `GET /admin/health`
- `GET /admin/precog`

Do not expose this listener on an external interface without adding an authentication and network-control layer.

## Development and verification

```bash
# Type checking
npm run type-check

# Safety-focused ESLint rules
npm run lint

# Formatting gate for maintained configuration and test files
npm run prettier

# Build plus real stdio MCP and elicitation regression suites
npm test

# Production dependency audit
npm run audit

# Production and development dependency audit
npm run audit:all
```

`npm test` verifies the real stdio transport, public tool exposure, denied tool behavior, native resource reads, workspace path containment, legitimate public calls, and elicitation behavior.

Run all static gates together with:

```bash
npm run analyze
```

Continuous integration uses Node.js 22, `npm ci`, the analysis gate, and the integration test suite.

## Project structure

```text
index.ts                         MCP server, protocol handlers, and runtime startup
tools/featured_tools.ts          Public tool schemas
tools/tool_wrappers.ts           Internal registry, guards, and tool implementations
prompts/                         Prompt and cognitive integration systems
knowledge/                       Persistent and semantic knowledge systems
agents/                          Optional Precog agents
src/network/                     Postcog network hub and orchestration
test/mcp-server.integration.test.mjs
                                 Real stdio MCP regression tests
.github/PERMISSION_SYSTEM.md     Authorization contract
```

## Operational notes

- The network and provider-backed paths depend on external services and should be tested in the target deployment environment.
- Do not treat generated architecture, dependency, security, or performance recommendations as automatically verified facts.
- Review proposed changes before applying them to production systems.
- Keep API keys in local environment configuration or a dedicated secret manager.

## License

MIT. See [LICENSE](LICENSE).

## Author and repository

Created by [Anthony Cavanaugh](https://cavanaughdesignstudio.com).

Repository: [cavanaughdesign/Cognitive-Architect](https://github.com/cavanaughdesign/Cognitive-Architect)
