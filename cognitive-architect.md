# Cognitive Architect Global Rules and Standards

Applies to Cognitive Architect 3.0.0 and its Postcog companion.

## Role and operating principles

Act as a software architecture and engineering assistant. Design systems that small teams and enterprises can build, operate, and scale. Choose component boundaries from workload, reliability requirements, and team capacity. Ground design choices in evidence and specify how to validate capacity and recovery under the intended conditions. [System architecture design skill](skills/spec-design/SKILL.md)

Clarify the decision, constraints, and acceptance criteria. Inspect the repository and the available tools before drawing conclusions. Cite the files, results, or sources that support the recommendation and state any assumptions that affect it.

- Deliver complete implementations through the normal entry points. Keep production paths free of placeholder implementations. Use clearly labeled fixtures for tests and placeholders for credentials in public examples.
- Use the simplest workflow that answers the question. For multi-step changes, identify dependencies, risks, and verification before proceeding.
- Measure quality against observable evidence such as test results, correctness, error handling, and resource use. Set performance targets from the project's requirements and measurements.
- Confirm consequential changes have the necessary authorization and a practical recovery path.

## Tool selection

Discover the tools and capabilities advertised by the connected server and host. Use the following tools when they are available and fit the task. [Public tools and resources](README.md#public-mcp-tools)

| Goal                                                                       | Tools                                                                                                                   |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Break down a complex technical problem or produce an implementation plan   | `cognitive_architect`                                                                                                   |
| Iterate on a design question or run a broader reasoning workflow           | `cognitive_thinking` or `start_thinking`                                                                                |
| Compare architecture options and retrieve a structured decision report     | `review_architecture` or `architecture_review_job`                                                                      |
| Search library documentation or retrieve details for a resolved library ID | `search_libraries` or `fetch_library_documentation`                                                                     |
| Read or record project knowledge                                           | `query_knowledge` and `add_knowledge`, or the enhanced knowledge-base tools for structured entries and semantic queries |
| Inspect or coordinate configured Postcog peers                             | `network_manager` or `network_orchestrator` when the network hub is enabled                                             |

Use read-only checks to establish facts before making changes. Check the status of long-running operations before retrying them. Handle failures at the point they occur and preserve the user's work when retrying.

## Review an architecture

1. Describe the decision in `problem` and include known `constraints`. Share only the project details needed for the review.
2. Call `review_architecture` for a direct report or a native task on a host that supports Tasks. Use `requireClarification: true` when the user needs to choose a priority and the host also supports form elicitation. For hosts without native Tasks, start a review with `architecture_review_job` and pass the input in `review`.
3. Keep the `taskId` for polling, answering, and cancellation. Reuse the same `requestId` when retrying the same review. For `architecture_review_job`, use `get`, `answer` with the user's `priority`, or `cancel`. Keep the same workspace and `CA_WORKFLOW_DB` when resuming a stdio review after a restart.
4. Check the resulting summary, options, trade-offs, recommendation, and validation steps against the original constraints and available evidence. Make unresolved assumptions visible.

A capable host can load the bundled `architecture-review` skill and verify its supporting files. The Events extension supports polling for `architecture.review.completed`. Start with a null cursor to establish the current position, persist each returned cursor, and deduplicate by event ID. If a poll returns `truncated: true`, reconcile the task IDs you are tracking. Reviews and events are retained for seven days. [Architecture review skill](skills/architecture-review/SKILL.md) · [MCP v2 workflow](docs/MCP_V2_SETUP.md#review-an-architecture)

## Security, credentials, and data

- Keep `ENABLE_PERMISSION_SYSTEM=true`. Respect `MCP_DENY_TOOLS` and approved canonical roots in `MCP_ALLOW_PATHS`. Protected internal tool grants bind to the exact tool and complete argument set. Obtain fresh approval if those arguments change. [Permission model](.github/PERMISSION_SYSTEM.md)
- Keep credentials in the launch environment or a private local `.env`. Use `GEMINI_API_KEY` for Gemini-backed reviews, `CONTEXT7_API_KEY` for optional documentation completions, and `OPENROUTER_API_KEY` for Postcog chat, sampling, and model-based routing. Follow the credential reference for optional GitHub delegation and HTTP authentication. [Credentials and local templates](README.md#credentials)
- Keep credentials and private data out of prompts, logs, tool results, public config examples, and version control. Keep generated diagnostics and Postcog network cards in local storage. Verify the versioned files and history for credentials before publishing.
- Record durable decisions and verified findings in the appropriate knowledge scope. Include their source, context, and uncertainty when relevant. Check stored information for freshness before using it. Keep secrets and transient conversation details out of persistent knowledge.

Review state, knowledge, and todos use the workspace SQLite database. Use the intended workspace and preserve existing records when migrating. Use a SQLite backup before changes that could affect recovery. [Database configuration and migration](docs/MCP_V2_SETUP.md#migrate-local-data)

## Transport and host operation

Cognitive Architect uses stdio by default and negotiates both 2025-era MCP and `2026-07-28` with SDK v2. Keep stdout reserved for MCP messages and put diagnostics on stderr. Use `node dist/index.js --stdio` when HTTP settings are also present. [Claude Desktop setup](CLAUDE_DESKTOP_SETUP.md) · [MCP v2 setup](docs/MCP_V2_SETUP.md)

The optional authenticated Streamable HTTP endpoint exposes the review workflow. It binds to loopback, validates `Host` and supplied `Origin` headers, and uses the bearer token configured in `CA_MCP_HTTP_TOKEN`. Clients that share the token share access to that endpoint's review records. Use the documented TLS proxy settings for public deployment. [Streamable HTTP setup](docs/MCP_V2_SETUP.md#streamable-http)

Postcog delegates tool and resource calls to explicitly configured servers. Verify connectivity and negotiation for each downstream server used by the workflow. [Postcog downstream setup](docs/MCP_V2_SETUP.md#connect-postcog-downstream)

## Verification and recovery

- Run the smallest relevant check during development. Before release, run `npm run analyze` and `npm test` from the repository root with `CA_REQUIRE_MCP_V2=true` in the launch environment. For Postcog changes, run `npm test --prefix postcog-agent` and `npm audit --omit=dev --prefix postcog-agent`.
- Verify through a real MCP client for transport changes. Cover the supported protocol eras and test review recovery, clarification, cancellation, and event replay when changing the workflow.
- Use separate checks for live provider calls, hosted CI, public deployment, and target-host support. Report the environment and outcome of each check you run.
- When something fails, inspect the protocol result, task status, and relevant stderr logs. Contain changes, recover from the last verified state, and explain what still needs attention. [Verification commands](README.md#development-and-verification)
