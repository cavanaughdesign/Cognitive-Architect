# Permission and tool authorization

## Security model

The MCP transport exposes only the tools returned by `tools/list`. Internal file,
browser, batching, and command wrappers are not callable by naming them in a
`tools/call` request.

Every tool execution, including nested calls made by orchestration tools, passes
through the same authorization guard. The guard applies controls in this order:

1. `MCP_DENY_TOOLS` and runtime deny rules.
2. Exact-argument permission grants for protected internal tools.
3. Canonical path containment for file operations.
4. Runtime approval and dry-run policy.

A deny-list decision always wins. A tool cannot grant permission to itself.

## Protected internal tools

These tools require trusted host approval by default:

- `browser_action`
- `_internal_google_search`
- `batch_tool_call`
- `execute_command`

They are internal capabilities, not public MCP permission-management tools.
`grant_tool_permission`, `revoke_tool_permission`, and
`list_permission_grants` are intentionally absent from `tools/list` and are
rejected at the MCP boundary.

## Exact-argument grants

Trusted in-process integrations may use the exported host API after collecting
real user consent. A grant is bound to both the tool name and a stable
serialization of its complete arguments. Approval for one command, URL, or file
path does not authorize another.

One-time grants are consumed by the next matching guarded execution. Session
grants expire after `PERMISSION_EXPIRY_MS` and still apply only to the exact
approved arguments.

```ts
import { grantToolPermission, revokeToolPermission } from './dist/index.js';

const args = { command: 'npm test' };

// Call only after the host has obtained and validated explicit user approval.
grantToolPermission('execute_command', args, 'once');

// The same exact args may now pass the internal guard once.
// A different command remains denied.

revokeToolPermission('execute_command');
```

Do not expose these host functions as agent-callable MCP tools or HTTP routes.

## Configuration

```bash
# Keep enabled unless a trusted deployment has an equivalent external policy.
ENABLE_PERMISSION_SYSTEM=true

# Comma-separated protected internal tools.
INTERNAL_TOOLS_REQUIRE_PERMISSION=browser_action,_internal_google_search,batch_tool_call,execute_command

# Session grant lifetime in milliseconds. Default: one hour.
PERMISSION_EXPIRY_MS=3600000

# Hard deny list. These entries cannot be overridden by a permission grant.
MCP_DENY_TOOLS=execute_command,browser_action

# Absolute roots allowed for file operations. Defaults to the process cwd.
MCP_ALLOW_PATHS=C:\path\to\workspace
```

Setting `ENABLE_PERMISSION_SYSTEM=false` removes the approval requirement. Do
this only when another trusted authorization layer enforces an equivalent or
stricter policy.

## Path containment

File wrappers resolve `repo://` URIs against the repository root, reject lexical
escapes, canonicalize existing ancestors, and verify that symlink or junction
targets remain within an allowed root. Nonexistent write targets are checked
against their nearest existing ancestor.

## Expected denial behavior

Unauthorized MCP calls return `isError: true`. Internal wrapper calls return a
failure envelope and do not perform the requested operation. Clients should not
retry a denied operation with altered arguments unless the user explicitly
approves the new request.

## Verification

Run the real stdio integration suite:

```bash
npm test
```

The suite verifies that hidden command and file tools cannot be called through
MCP, deny rules apply to a public tool, advertised resources can be read, paths
outside the workspace are blocked, and legitimate public tool calls still work.
