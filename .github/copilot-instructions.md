**Big Picture**
- Cognitive Architect runs as an MCP server (`index.ts`) that layers a `SequentialThinkingServer` façade over the `DynamicReasoningEngine` plus precog tooling; most features route through the tool wrappers in `tools/tool_wrappers.ts`.
- The runtime boots through `StartupInitializationManager` (`startup-initialization.ts`) to wire Enhanced/Legacy Precog agents, the Minority Report generator, Todo service, and the persistent knowledge base before exposing tools.
- Core subsystems live under `src/`: `core/` hosts the reasoning engine and LLM adapters, `orchestration/` manages downstream MCP servers, `monitoring/` & `observability/` feed metrics into `data/observability/` via the `get_metrics`/`create_alert` tools.

**Reasoning Engine**
- `DynamicReasoningEngine` coordinates problem decomposition → research → solution generation → validation → synthesis while orchestrating registered tools (`TOOL_REGISTRY`); prefer updating its helper methods rather than duplicating logic elsewhere.
- When adding tools, ensure the metadata in `TOOL_REGISTRY` includes `name`, `description`, and `category`—`selectOptimalToolsImpl` lowercases those fields and throws `Cannot read properties of undefined (reading 'toLowerCase')` if any are missing or non-strings.

**Tooling Surface**
- Public MCP tooling is centralized in `tools/tool_wrappers.ts`; internal helpers often normalize heterogeneous tool outputs, so reuse the provided transformers (e.g., `normalizeToolResponse`) instead of rolling custom parsers.
- `start_thinking` chains `cognitive_architect` → `cognitive_thinking` and enforces quality gates through `qualityEngine`; respect that flow when extending cognitive workflows.

**Knowledge & Data**
- Semantic memory persists under `knowledge/` (TypeScript logic) and `memory.db` (SQLite); the `add_knowledge`/`query_knowledge` tools expect valid JSON metadata.
- Generated observability artifacts and precog health data are written to `data/`; avoid hard-coding alternate locations so metrics continue to surface through MCP tools.

**Build & Runtime**
- Source of truth is TypeScript; compilation targets `dist/` with NodeNext module resolution—always import with `.js` extensions even inside `.ts` files.
- Standard loop: `npm install`, `npm run build`, `npm start` (or execute `dist/index.js` via the `mcp-server-cognitive-architect` bin). `npm run dev`/`npm run watch` keep `tsc` in watch mode.
- Guardrail env vars (`MCP_DENY_TOOLS`, `MCP_ALLOW_PATHS`, `MCP_DRY_RUN`, `ENABLE_BASE_PROMPT_SYSTEM`, etc.) are read at startup; prefer updating `.env.example` when introducing new switches.

**Testing & Diagnostics**
- `npm test` rebuilds then runs `dist/test/test-base-prompt-system.js`; add new TypeScript tests under `test/` and ensure they compile during `npm run build`.
- Use `npm run analyze` before publishing—this runs `tsc`, ESLint, Prettier, and `npm audit`. `npm run debug-cognitive-tools` executes the packaged MCP tool diagnostics with ts-node loader hints.

**Conventions**
- Follow the no-placeholder policy from `cognitive-architect.md`: production-ready outputs, explicit risk/assumption reporting, and knowledge updates after major flows.
- Keep feature hooks inside existing abstractions (e.g., expand `registerReasoningStrategies` instead of ad-hoc conditionals); tests such as `test/test-dynamic-reasoning-engine.js` expect that pipeline.
- Observability and todo workflows depend on `TodoService` (`src/utils/TodoService.ts`); reuse it for task tracking so UI clients stay in sync.

**Deploy & Integration Notes**
- Enhanced precog features require `GEMINI_API_KEY`; without it the startup manager logs warnings and skips the advanced agents—handle that gracefully in new code paths.
- External MCP federation goes through `MCPOrchestrator` (`src/orchestration/MCPOrchestrator.ts`); use its `registerServer`/`orchestrateRequest` APIs rather than manual load-balancing.

**When Something Breaks**
- `Cannot read properties of undefined (reading 'toLowerCase')` during tool orchestration usually means a malformed tool record—check `tools/tool_wrappers.ts` and any recent additions to `TOOL_REGISTRY`.
- Precog initialization failures are summarized in startup logs and bubbled via `StartupInitializationManager.initialize()` results; capture those errors in the knowledge base via `add_knowledge` so subsequent sessions are aware.
