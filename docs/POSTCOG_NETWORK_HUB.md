# 🌐 Postcog Network Cards Management System

**Comprehensive guide to the Precog-powered Postcog network hub in Cognitive Architect**

---

## 📋 Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Features](#features)
- [Configuration](#configuration)
- [MCP Tools](#mcp-tools)
- [MCP Resources](#mcp-resources)
- [MCP Prompts](#mcp-prompts)
- [Usage Examples](#usage-examples)
- [Integration with Precogs](#integration-with-precogs)
- [API Reference](#api-reference)

---

## Overview

The Postcog Network Cards Management System provides centralized orchestration and discovery for distributed Postcog MCP servers. It acts as a hub that:

- **Discovers** Postcog peers via mDNS/DNS-SD
- **Monitors** peer health and trust scores
- **Orchestrates** multi-peer workflows
- **Analyzes** network topology with Precog intelligence
- **Coordinates** task delegation across capable peers

**Precog Integration**: Powered by Agatha (pattern recognition), Arthur (workflow optimization), and Dash (trend analysis) with graceful fallback when Precogs are unavailable.

---

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│         Cognitive Architect MCP Server (Hub)                 │
│                                                              │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  Postcog Network Hub                                   │ │
│  │  • mDNS Discovery Service                              │ │
│  │  • Heartbeat Monitoring                                │ │
│  │  • Trust Score Calculation                             │ │
│  │  • Topology Management                                 │ │
│  └────────────────────────────────────────────────────────┘ │
│                           │                                  │
│  ┌────────────────────────┼────────────────────────────┐    │
│  │  Precog Intelligence   │                            │    │
│  │  • Agatha: Peer        │  Fallback: Heuristics     │    │
│  │    Analysis            │  • Trust scoring           │    │
│  │  • Arthur: Workflow    │  • Capability matching     │    │
│  │    Optimization        │  • Health monitoring       │    │
│  │  • Dash: Trend         │                            │    │
│  │    Detection           │                            │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                              │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  MCP Endpoints                                         │ │
│  │  • Tools: network_manager, network_orchestrator        │ │
│  │  • Resources: network://topology, peers, health       │ │
│  │  • Prompts: coordination, diagnostics, discovery      │ │
│  └────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
                          │
        ┌─────────────────┼─────────────────┐
        │                 │                 │
┌───────────────┐ ┌───────────────┐ ┌───────────────┐
│ Postcog #1    │ │ Postcog #2    │ │ Postcog #3    │
│ (v2.1)        │ │ (v2.1)        │ │ (v2.1)        │
│               │ │               │ │               │
│ • Tools       │ │ • Tools       │ │ • Tools       │
│ • Encryption  │ │ • Encryption  │ │ • Encryption  │
│ • Platform    │ │ • Platform    │ │ • Platform    │
│   Detection   │ │   Detection   │ │   Detection   │
│ • Precog      │ │ • Precog      │ │ • Precog      │
│   Agents      │ │   Agents      │ │   Agents      │
└───────────────┘ └───────────────┘ └───────────────┘
```

---

## Features

### 🔍 Peer Discovery

- **mDNS/DNS-SD**: Automatic discovery using multicast DNS on port 5353
- **Heartbeat Protocol**: 30-second heartbeat intervals with 90-second timeout
- **Platform Detection**: Identifies IDE, languages, frameworks, build tools
- **Precog Discovery**: Detects Agatha, Arthur, Dash, MinorityReport agents
- **Ollama Detection**: Discovers local LLM models

### 📊 Health Monitoring

- **Trust Scoring**: 0-1 scale based on reliability and performance
- **Response Tracking**: Latency measurement and success rate
- **Status Classification**: Online, degraded, offline
- **Trust Decay**: 5% decay per missed heartbeat
- **Capability Tracking**: Available, degraded, unavailable tools

### 🎯 Network Orchestration

- **Optimal Peer Selection**: Precog-powered or trust-based fallback
- **Task Delegation**: Route tasks to capable peers automatically
- **Workflow Coordination**: Sequential, parallel, or adaptive modes
- **Message Broadcasting**: Encrypted P2P communication
- **Dependency Tracking**: Multi-step workflow dependencies

### 🧠 Precog Intelligence (with Fallback)

**When Precogs Available**:
- Agatha analyzes peer patterns and capabilities
- Arthur optimizes workflow distribution
- Dash detects network trends and anomalies

**When Precogs Unavailable**:
- Heuristic-based trust scoring
- Capability-based peer matching
- Simple round-robin or trust-sorted selection

---

## Configuration

### Environment Variables

```bash
# .env

# Enable/disable network hub (default: true)
ENABLE_NETWORK_HUB=true

# mDNS discovery port (default: 5353)
NETWORK_DISCOVERY_PORT=5353

# Heartbeat interval in milliseconds (default: 30000 = 30s)
NETWORK_HEARTBEAT_INTERVAL=30000

# Peer timeout in milliseconds (default: 90000 = 90s)
NETWORK_PEER_TIMEOUT=90000

# Trust decay rate (default: 0.95 = 5% decay per heartbeat)
NETWORK_TRUST_DECAY=0.95
```

### Hub Initialization

The network hub initializes automatically when the Cognitive Architect server starts (if `ENABLE_NETWORK_HUB=true`):

```typescript
// Automatic initialization in runServer()
if (ENABLE_NETWORK_HUB) {
  const networkHub = initializeNetworkHub(enhancedPrecogSystem);
  await networkHub.initialize();
}
```

---

## MCP Tools

### 🌐 network_manager

**Manage peers, topology, and health monitoring**

#### Actions

##### `list_peers`
List all discovered Postcog peers with optional filtering.

```json
{
  "action": "list_peers",
  "filter": {
    "status": "online",
    "minTrustScore": 0.7,
    "requiredCapabilities": ["cognitive_architect", "file_operations"]
  }
}
```

**Response**:
```json
{
  "success": true,
  "totalPeers": 5,
  "peers": [
    {
      "id": "postcog-abc123",
      "name": "Development Postcog",
      "version": "2.1.0",
      "capabilities": {
        "tools": ["cognitive_architect", "file_operations"],
        "protocols": ["mcp/tools", "mcp/sampling"],
        "modelProviders": ["openrouter", "ollama"]
      },
      "platformDetection": {
        "ide": "vscode",
        "languages": ["typescript", "python"],
        "frameworks": ["react", "fastapi"]
      },
      "health": {
        "status": "online",
        "trustScore": 0.85,
        "responseTimeMs": 45
      }
    }
  ]
}
```

##### `get_peer`
Get detailed information about a specific peer.

```json
{
  "action": "get_peer",
  "peerId": "postcog-abc123"
}
```

##### `get_topology`
View complete network topology with connections and clusters.

```json
{
  "action": "get_topology"
}
```

**Response**:
```json
{
  "success": true,
  "topology": {
    "hubId": "cognitive-hub-xyz789",
    "totalPeers": 5,
    "activePeers": 4,
    "dormantPeers": 1,
    "connections": [
      {
        "from": "cognitive-hub-xyz789",
        "to": "postcog-abc123",
        "type": "direct",
        "strength": 0.85,
        "latencyMs": 45
      }
    ],
    "clusters": [
      {
        "id": "cluster-0",
        "members": ["postcog-abc123", "postcog-def456"],
        "capabilities": ["cognitive_architect"]
      }
    ]
  }
}
```

##### `get_health`
Check health of specific peer or entire network.

```json
// Specific peer
{
  "action": "get_health",
  "peerId": "postcog-abc123"
}

// Entire network
{
  "action": "get_health"
}
```

##### `refresh_discovery`
Trigger new mDNS discovery announcement.

```json
{
  "action": "refresh_discovery"
}
```

##### `get_clusters`
View peer clusters grouped by capabilities.

```json
{
  "action": "get_clusters"
}
```

---

### 🎯 network_orchestrator

**Coordinate multi-peer workflows and task delegation**

#### Actions

##### `execute_task`
Delegate a task to the optimal peer.

```json
{
  "action": "execute_task",
  "task": {
    "description": "Analyze codebase for security vulnerabilities",
    "requiredCapabilities": ["static_analysis", "security_audit"],
    "targetPeerId": "postcog-abc123",  // Optional
    "timeout": 60000,
    "retryPolicy": "exponential"
  }
}
```

**Response**:
```json
{
  "success": true,
  "taskId": "task-1234567890",
  "selectedPeer": {
    "id": "postcog-abc123",
    "name": "Security Postcog",
    "capabilities": ["static_analysis", "security_audit", "code_review"]
  },
  "status": "delegated",
  "executionTimeMs": 125
}
```

##### `broadcast_message`
Send messages to all or specific peers.

```json
{
  "action": "broadcast_message",
  "message": {
    "type": "status_update",
    "payload": {
      "event": "deployment_started",
      "timestamp": "2025-01-15T10:30:00Z"
    },
    "targetPeerIds": ["postcog-abc123", "postcog-def456"]  // Empty = all
  }
}
```

##### `query_peers`
Query active peers for status and capabilities.

```json
{
  "action": "query_peers"
}
```

##### `coordinate_workflow`
Plan and execute multi-step workflows.

```json
{
  "action": "coordinate_workflow",
  "workflow": {
    "name": "Full Stack Deployment",
    "coordinationMode": "sequential",
    "steps": [
      {
        "stepId": "build-frontend",
        "requiredCapabilities": ["build_tools", "npm"],
        "action": "npm run build",
        "dependencies": []
      },
      {
        "stepId": "test-backend",
        "requiredCapabilities": ["testing", "python"],
        "action": "pytest",
        "dependencies": ["build-frontend"]
      },
      {
        "stepId": "deploy-app",
        "peerId": "postcog-production",  // Force specific peer
        "requiredCapabilities": ["deployment", "docker"],
        "action": "docker-compose up",
        "dependencies": ["build-frontend", "test-backend"]
      }
    ]
  }
}
```

**Response**:
```json
{
  "success": true,
  "workflowId": "workflow-1234567890",
  "coordinationMode": "sequential",
  "totalSteps": 3,
  "assignedSteps": 3,
  "executionPlan": [
    {
      "stepId": "build-frontend",
      "peerId": "postcog-abc123",
      "peerName": "Frontend Postcog",
      "status": "assigned"
    },
    {
      "stepId": "test-backend",
      "peerId": "postcog-def456",
      "peerName": "Testing Postcog",
      "status": "assigned"
    },
    {
      "stepId": "deploy-app",
      "peerId": "postcog-production",
      "peerName": "Production Postcog",
      "status": "assigned"
    }
  ]
}
```

---

## MCP Resources

### network://topology

Returns complete network topology including peers, connections, and clusters.

**Access**: `read` via `context_resources` tool or MCP resource URI

```json
{
  "hubId": "cognitive-hub-xyz789",
  "totalPeers": 5,
  "activePeers": 4,
  "dormantPeers": 1,
  "peers": { /* Map of peer IDs to EnhancedPostcogNetworkCard */ },
  "connections": [ /* Array of connection objects */ ],
  "clusters": [ /* Array of capability-based clusters */ ],
  "timestamp": "2025-01-15T10:30:00Z"
}
```

### network://peers

Lists all discovered peers with capabilities and health status.

```json
{
  "peers": [
    {
      "id": "postcog-abc123",
      "name": "Development Postcog",
      "capabilities": { /* ... */ },
      "health": { /* ... */ }
    }
  ],
  "totalPeers": 5
}
```

### network://health

Network-wide health metrics and summary.

```json
{
  "hubId": "cognitive-hub-xyz789",
  "totalPeers": 5,
  "activePeers": 4,
  "dormantPeers": 1,
  "averageTrustScore": 0.78,
  "averageLatency": 52.3,
  "timestamp": "2025-01-15T10:30:00Z"
}
```

---

## MCP Prompts

### network-coordination

Generate coordination strategies for multi-peer task execution.

**Arguments**:
- `task_description` (required): Task to coordinate
- `available_peers` (optional): Number of available peers
- `coordination_mode` (optional): sequential, parallel, or adaptive

### peer-communication

Generate structured P2P messages.

**Arguments**:
- `message_type` (required): request, response, notification, heartbeat
- `target_peer` (required): Peer ID or "broadcast"
- `content` (required): Message payload

### network-diagnostics

Analyze network health and recommend optimizations.

**Arguments**:
- `topology_data` (required): Current topology
- `health_metrics` (optional): Health metrics

### workflow-orchestration

Create orchestration plans for complex workflows.

**Arguments**:
- `workflow_name` (required): Workflow name
- `workflow_steps` (required): Array of steps
- `peer_capabilities` (optional): Available peer capabilities

### peer-discovery

Generate peer discovery strategies.

**Arguments**:
- `discovery_mode` (optional): active, passive, hybrid
- `required_capabilities` (optional): Capabilities to look for

---

## Usage Examples

### Example 1: Discover and List Peers

```typescript
// Use network_manager to discover peers
const result = await call_tool('network_manager', {
  action: 'list_peers',
  filter: {
    status: 'online',
    minTrustScore: 0.5
  }
});

console.log(`Found ${result.totalPeers} peers`);
result.peers.forEach(peer => {
  console.log(`- ${peer.name}: ${peer.capabilities.tools.length} tools`);
});
```

### Example 2: Delegate Task to Optimal Peer

```typescript
// Precog-powered peer selection
const result = await call_tool('network_orchestrator', {
  action: 'execute_task',
  task: {
    description: 'Run comprehensive test suite',
    requiredCapabilities: ['testing', 'pytest', 'coverage'],
    timeout: 120000,
    retryPolicy: 'exponential'
  }
});

if (result.success) {
  console.log(`Task delegated to ${result.selectedPeer.name}`);
  console.log(`Task ID: ${result.taskId}`);
}
```

### Example 3: Coordinate Multi-Step Workflow

```typescript
const workflow = await call_tool('network_orchestrator', {
  action: 'coordinate_workflow',
  workflow: {
    name: 'CI/CD Pipeline',
    coordinationMode: 'sequential',
    steps: [
      {
        stepId: 'lint',
        requiredCapabilities: ['linting', 'eslint'],
        action: 'eslint src/'
      },
      {
        stepId: 'test',
        requiredCapabilities: ['testing', 'jest'],
        action: 'npm test',
        dependencies: ['lint']
      },
      {
        stepId: 'build',
        requiredCapabilities: ['build_tools', 'webpack'],
        action: 'npm run build',
        dependencies: ['test']
      }
    ]
  }
});

console.log(`Workflow planned: ${workflow.assignedSteps}/${workflow.totalSteps} steps assigned`);
```

### Example 4: Monitor Network Health

```typescript
// Read network health resource
const healthResource = await call_tool('context_resources', {
  action: 'read',
  uri: 'network://health'
});

const health = JSON.parse(healthResource.content[0].text);
console.log(`Network Health:`);
console.log(`- Active Peers: ${health.activePeers}/${health.totalPeers}`);
console.log(`- Avg Trust Score: ${health.averageTrustScore.toFixed(2)}`);
console.log(`- Avg Latency: ${health.averageLatency.toFixed(1)}ms`);
```

---

## Integration with Precogs

### Precog-Powered Features

**Agatha (Pattern Recognition)**:
- Analyzes peer capability patterns
- Detects anomalous behavior
- Identifies optimal peer configurations

**Arthur (Workflow Optimization)**:
- Selects optimal peers for tasks
- Optimizes workflow distribution
- Predicts bottlenecks

**Dash (Trend Analysis)**:
- Monitors network trends
- Predicts peer reliability
- Suggests capacity planning

### Fallback Behavior

When Precogs are unavailable:
1. **Trust-Based Selection**: Sorts peers by trust score
2. **Capability Matching**: Filters by required capabilities
3. **Heuristic Scoring**: Uses simple formulas for peer evaluation
4. **Round-Robin**: Load balances across available peers

---

## API Reference

### PostcogNetworkHub Class

```typescript
class PostcogNetworkHub extends EventEmitter {
  // Initialize hub
  async initialize(): Promise<void>
  
  // Shutdown hub
  async shutdown(): Promise<void>
  
  // Query methods
  getTopology(): NetworkTopology
  getPeerById(peerId: string): EnhancedPostcogNetworkCard | undefined
  getPeerHealth(peerId: string): PeerHealthStatus | undefined
  getAllPeers(): EnhancedPostcogNetworkCard[]
  getActivePeers(): EnhancedPostcogNetworkCard[]
  
  // Orchestration
  selectOptimalPeerForTask(
    taskDescription: string,
    requiredCapabilities: string[]
  ): Promise<string | null>
  
  // Events
  on('hub:initialized', handler)
  on('peer:discovered', handler)
  on('peer:updated', handler)
  on('peer:timeout', handler)
  on('peer:precog_analysis', handler)
}
```

### Network Card Interfaces

```typescript
interface EnhancedPostcogNetworkCard extends PostcogNetworkCard {
  encryption?: {
    encryptionKey: string;
    encryptionIV: string;
    algorithm: string;
  };
  platformDetection?: {
    ide?: string;
    workspace?: string;
    languages?: string[];
    frameworks?: string[];
    buildTools?: string[];
    containerized?: boolean;
  };
  precogAgents?: Array<{
    agentName: string;
    endpoint: string;
    local: boolean;
    capabilities: string[];
    healthStatus: string;
  }>;
  ollamaModels?: string[];
  trustScore?: number;
}
```

---

## Troubleshooting

### Peers Not Discovered

1. Check mDNS multicast is allowed on your network
2. Verify `NETWORK_DISCOVERY_PORT` (default 5353)
3. Ensure Postcog servers are broadcasting

### Low Trust Scores

- Check network latency
- Verify peer heartbeat responses
- Review error logs for failed requests

### Precog Analysis Not Working

- Verify `GEMINI_API_KEY` is set
- Check Precog system initialization logs
- Fallback will activate automatically

---

## Next Steps

1. **Start the Cognitive Architect Hub**: `npm start`
2. **Launch Postcog Servers**: Start multiple Postcog agents
3. **Monitor Discovery**: Use `network_manager` to list peers
4. **Delegate Tasks**: Use `network_orchestrator` for workflows
5. **View Topology**: Check `network://topology` resource

**Happy orchestrating! 🌐**
