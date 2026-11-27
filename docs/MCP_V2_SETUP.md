# Run Cognitive Architect with MCP v2

Use Node.js 22.13 or newer. From the repository root, run:

```sh
npm ci
npm test
npm start
```

The existing host command remains `node dist/index.js` over stdio. Use the same working directory and `CA_WORKFLOW_DB` across launches to resume jobs. `CA_REQUIRE_MCP_V2=true` makes a missing SDK a startup error and is used in CI. Set `GEMINI_API_KEY` in the server environment to generate reports. Values in the inherited process environment take precedence over `.env`. `GEMINI_TEXT_MODEL` selects the model and defaults to `gemini-3.6-flash` for reviews. When a service starts under a different Windows account, set the key in that service's environment.

Use `node dist/index.js --stdio` to select stdio explicitly when the environment also contains HTTP settings. [Claude Desktop setup](../CLAUDE_DESKTOP_SETUP.md)

## Review an architecture

1. Connect a host and invoke `review_architecture` with a design question in `problem` and optional `constraints`. The report includes options, trade-offs, a recommendation, and verification steps.
2. On a host with native Tasks and form elicitation, pass `requireClarification: true` to ask for a review priority inside a durable task. Use a unique `requestId` per logical review and reuse it on retries. Keep the returned task ID for polling, replying, and cancellation.
3. On any supported host, `architecture_review_job` accepts `action: start` with the review arguments in `review`. Use `get`, `answer`, or `cancel` with the returned `taskId`. For `answer`, supply the user's `priority`. Plain reviews can also run as synchronous tool calls.

The Events extension advertises poll delivery for `architecture.review.completed`. Send a null cursor to start at the current position, then persist the cursor returned from each poll. Deduplicate by event ID and reconcile tracked tasks if `truncated` is true. Successful review completion commits the result and event together. Cancelled and provider-error outcomes are visible in task status. Task and event retention is seven days.

## Bundled skills

Clients can discover both workflows with `skills/list`, request the selected entry with `skills/get`, and verify its files against the published digests.

- Use `spec-design` to turn workload and operating requirements into a system architecture. It covers component and data boundaries, implementation order, evidence for design choices, and how to validate the next scaling step. [Spec design](../skills/spec-design/SKILL.md)
- Use `architecture-review` to compare alternatives against the same workload and requirements, assess the evidence, and identify the test that could change the decision. [Architecture review](../skills/architecture-review/SKILL.md)

Both skills use Context7 when a decision depends on documented library behavior. Over stdio, the host can call `search_libraries` and `fetch_library_documentation`. For an HTTP-only review, supply the relevant documentation finding and source in `problem`. The review generator uses the evidence in the request.

## Streamable HTTP

Set `CA_MCP_HTTP_PORT` to select the HTTP entry point, then start the same compiled command. It binds `/mcp` to `127.0.0.1`. Supply a random `CA_MCP_HTTP_TOKEN` of at least 32 characters. Clients send `Authorization: Bearer <token>`. For a remote deployment, set `CA_MCP_HTTP_URL` to the exact public HTTPS URL ending in `/mcp`. Configure the TLS reverse proxy to preserve the public `Host` and forward `Authorization`, `Origin`, and MCP headers to the loopback listener. Keep the backend port private. An authenticated `GET /healthz` verifies readiness with the same Host and optional Origin checks.

HTTP is a single-principal review deployment. Everyone with the configured bearer token shares access to that endpoint's review records. It exposes the review tools and bundled Skills, plus the modern Tasks and Events methods. The stdio launch exposes the existing cognitive tools, knowledge, and Postcog features.

Each HTTP process admits four simultaneous immediate reviews. Additional calls receive a busy error. Clients can retry with backoff or submit a durable review. The durable worker runs separately and the active job limit is 50. Set connection and request rate limits at the reverse proxy for your deployment. Use authenticated health checks and measure provider concurrency and queue age under your intended workload before opening access.

## Migrate local data

The local database defaults to `data/architecture-reviews.sqlite`. Set the same absolute `CA_WORKFLOW_DB` in Cognitive Architect and Postcog to share that database across launch directories. Keep it on a local disk. SQLite leases allow multiple processes on one machine to run the review worker safely.

Stop older writers before cutover. On first access, knowledge, its indexes and embedding cache, and todos import from their existing files. Each knowledge directory retains its own scope and record IDs. Keep any legacy knowledge files in `dist/data` through first import before cleaning the build directory. Postcog imports the tables in `$POSTCOG_DATA_DIR/postcog-memory.db` when it initializes network memory. Its existing default data directory applies when `POSTCOG_DATA_DIR` is unset. Each import runs once in the target database and preserves the legacy files. Verify counts and representative IDs after cutover. Use SQLite's backup operation before rolling back so post-cutover writes remain available.

## Connect Postcog downstream

Postcog uses SDK 2.4.0 for downstream tool and resource calls. A `command` entry uses stdio. A `url` entry uses Streamable HTTP. Both negotiate the modern and legacy eras. Set `transport: "sse"` for a legacy SSE endpoint, or use a URL ending in `/sse`. Existing `cwd`, `args`, and `env` settings apply to stdio. HTTP accepts `headers`. Use `${VARIABLE_NAME}` in `headers` or `env` values to read credentials from the Postcog process environment.

## Verify the cutover

- Set `CA_REQUIRE_MCP_V2=true` and run `npm test` to require the spawned v2 stdio and authenticated HTTP tests alongside the legacy, workflow, and migration regressions.
- Install and test the companion with `npm ci --prefix postcog-agent` and `npm test --prefix postcog-agent`. The suite covers inbound legacy and modern stdio, downstream delegation, and migration of SQLite memory.
- Verify the intended IDE or host separately. Support for rendering a skill, completing a task's form, and consuming an event feed depends on the host and the negotiated extension. [Tasks](https://modelcontextprotocol.io/extensions/tasks/overview) · [Skills](https://modelcontextprotocol.io/extensions/skills/overview) · [Events](https://modelcontextprotocol.io/extensions/events/overview)
