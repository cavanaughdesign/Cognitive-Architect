# Postcog Network Architecture

## Overview

The **Cognitive Postcog Network** enables multiple Postcog agents to form a **distributed, self-organizing cognitive mesh** for collaborative task execution, resource sharing, and intelligent workflow coordination.

## 🏗️ Architecture Components

### 1. Network Identity System (`network-identity.ts`)

**Purpose**: Cryptographic identity and peer discovery for multi-agent networks

#### PostcogNetworkCard
Each Postcog agent has a unique network identity card containing:

```typescript
interface PostcogNetworkCard {
  // Identity
  id: string;                    // UUID
  name: string;                  // Human-readable name
  version: string;               // Agent version
  
  // Cryptographic Credentials
  credentials: {
    publicKey: string;           // Ed25519 public key
    certificateHash: string;     // SHA-256 hash
    networkSecret: string;       // Shared secret for auth
  };
  
  // Capabilities
  capabilities: {
    protocols: string[];         // MCP protocols supported
    models: string[];            // LLM models available
    tools: string[];             // Tool names
    maxConnections: number;      // Peer limit
  };
  
  // Network Configuration
  network: {
    addresses: string[];         // IPv4/IPv6 addresses
    port: number;                // Listen port
    mdnsService: string;         // _postcog._tcp
  };
  
  // System Information
  system: {
    platform: string;            // OS platform
    memory: number;              // Available MB
    cpu: number;                 // CPU cores
  };
}
```

#### NetworkCredentialsManager
Singleton service for credential management:

- **`generateNetworkCard()`** - Creates identity with Ed25519 keys and SHA-256 certificate
- **`verifyCredentials()`** - Validates peer trust before connection
- **`exportCard()` / `importCard()`** - Share credentials (base64 JSON)
- **`hashSecret()`** - Authenticate with network secret

#### NetworkDiscoveryService
Automatic peer discovery via mDNS/DNS-SD:

- **`startBroadcast()`** - Announce presence on 224.0.0.251:5353
- **`discoverPeers()`** - Find other Postcogs on LAN
- **`registerPeer()`** - Track discovered agents
- **`pruneStalePeers()`** - Remove inactive peers (5 min timeout)
- **`getNetworkTopology()`** - Map network structure

**mDNS Configuration:**
- Multicast group: `224.0.0.251`
- Port: `5353`
- Service type: `_postcog._tcp`

---

### 2. P2P Communication Channels (`communication-channels.ts`)

**Purpose**: WebSocket-based direct Postcog-to-Postcog messaging

#### Message Types

```typescript
enum MessageType {
  // Connection Management
  HANDSHAKE, PING, PONG, DISCONNECT,
  
  // Task Management
  TASK_REQUEST, TASK_RESPONSE, TASK_PROGRESS, TASK_CANCEL,
  
  // Resource Sharing
  RESOURCE_QUERY, RESOURCE_RESPONSE, RESOURCE_UPDATE,
  
  // Cognitive Coordination
  DELEGATION_REQUEST, DELEGATION_ACCEPT, DELEGATION_REJECT,
  
  // Network State
  STATE_SYNC, TOPOLOGY_UPDATE,
  
  // Broadcast
  BROADCAST, MULTICAST
}
```

#### PostcogChannel
Manages a single P2P connection:

```typescript
// Establish connection
await channel.connect();

// Send message
await channel.send(MessageType.TASK_REQUEST, { 
  task: "Analyze code quality",
  deadline: Date.now() + 60000
});

// Request-response pattern
const result = await channel.request(MessageType.RESOURCE_QUERY, {
  resource: "database/schema"
}, 30000); // 30s timeout

// Listen for messages
channel.on('message:TASK_RESPONSE', (msg) => {
  console.log('Task result:', msg.payload);
});

// Disconnect
await channel.disconnect();
```

**Features:**
- Automatic reconnection with message queuing
- Heartbeat/ping-pong every 15 seconds
- Request-response correlation with timeout
- Event-driven message handling

#### ChannelManager
Orchestrates multiple P2P channels:

```typescript
const manager = new ChannelManager(localCard);

// Start server to accept incoming connections
await manager.startServer(); // Listens on card.network.port

// Connect to remote peer
const channel = await manager.connectToPeer(remoteCard);

// Broadcast to all peers
await manager.broadcast(MessageType.STATE_SYNC, { 
  state: "ready",
  timestamp: Date.now()
});

// Multicast to specific peers
await manager.multicast(
  ['peer-1-id', 'peer-2-id'],
  MessageType.TASK_REQUEST,
  { task: "Collaborative code review" }
);

// Get statistics
const stats = manager.getStats();
console.log(`Active channels: ${stats.activeChannels}`);

// Shutdown gracefully
await manager.shutdown();
```

**Events:**
- `peer-connected` - New peer joined
- `peer-disconnected` - Peer left network
- `message` - Incoming message

---

### 3. Memory System (`memory-system.ts`)

**Purpose**: SQLite-based persistent storage for tasks, peers, sessions, settings

#### Database Schema

##### Tasks Table
```sql
CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  description TEXT NOT NULL,
  status TEXT NOT NULL,            -- pending, in_progress, completed, failed, cancelled
  priority TEXT NOT NULL,          -- low, normal, high, urgent
  assigned_peer TEXT,              -- Postcog ID
  created_by TEXT NOT NULL,        -- Postcog ID
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  completed_at INTEGER,
  deadline INTEGER,
  result TEXT,
  error TEXT,
  metadata TEXT                    -- JSON
);
```

##### Network Peers Table
```sql
CREATE TABLE network_peers (
  peer_id TEXT PRIMARY KEY,
  card_data TEXT NOT NULL,         -- JSON of PostcogNetworkCard
  trust_score REAL NOT NULL,       -- 0.0 - 1.0
  last_seen INTEGER NOT NULL,
  total_tasks INTEGER NOT NULL,
  successful_tasks INTEGER NOT NULL,
  failed_tasks INTEGER NOT NULL,
  avg_response_time REAL NOT NULL, -- milliseconds
  capabilities TEXT,               -- JSON array
  status TEXT NOT NULL             -- online, offline, busy
);
```

##### Sessions Table
```sql
CREATE TABLE sessions (
  session_id TEXT PRIMARY KEY,
  peer_id TEXT NOT NULL,
  state_data TEXT,                 -- JSON
  created_at INTEGER NOT NULL,
  expires_at INTEGER,
  active INTEGER NOT NULL          -- boolean
);
```

##### Settings Table
```sql
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  category TEXT,
  updated_at INTEGER NOT NULL
);
```

##### Task History Table
```sql
CREATE TABLE task_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id TEXT NOT NULL,
  peer_id TEXT,
  action TEXT NOT NULL,            -- created, updated, assigned, completed, failed
  timestamp INTEGER NOT NULL,
  metadata TEXT,
  FOREIGN KEY (task_id) REFERENCES tasks(id)
);
```

#### MemoryManager API

**Initialization:**
```typescript
const memory = new MemoryManager('./data'); // data directory
await memory.initialize(); // Creates schema if needed
```

**Task Operations:**
```typescript
// Create task
const task = await memory.createTask({
  id: 'task-123',
  description: 'Refactor authentication module',
  status: TaskStatus.PENDING,
  priority: TaskPriority.HIGH,
  createdBy: 'postcog-1',
  assignedPeer: 'postcog-2',
  deadline: Date.now() + 86400000 // 24 hours
});

// Get task
const task = await memory.getTask('task-123');

// Update task
await memory.updateTask('task-123', {
  status: TaskStatus.IN_PROGRESS,
  assignedPeer: 'postcog-3'
});

// List tasks
const tasks = await memory.listTasks({
  status: TaskStatus.IN_PROGRESS,
  assignedPeer: 'postcog-2',
  limit: 10,
  offset: 0
});

// Delete task
await memory.deleteTask('task-123');
```

**Peer Operations:**
```typescript
// Register or update peer
await memory.upsertPeer({
  peerId: 'postcog-2',
  cardData: JSON.stringify(remoteCard),
  trustScore: 0.85,
  lastSeen: Date.now(),
  totalTasks: 42,
  successfulTasks: 38,
  failedTasks: 4,
  avgResponseTime: 1250, // ms
  capabilities: JSON.stringify(['sampling', 'tools', 'prompts']),
  status: 'online'
});

// Get peer
const peer = await memory.getPeer('postcog-2');

// List peers
const onlinePeers = await memory.listPeers('online');

// Update trust score after task completion
await memory.updatePeerTrustScore('postcog-2', true, 1100);
// Calculates: success rate, avg response time, trust penalty

// Clean up offline peers
await memory.pruneOfflinePeers(300000); // 5 min timeout
```

**Session Operations:**
```typescript
// Create session
const session = await memory.createSession({
  sessionId: 'session-abc',
  peerId: 'postcog-1',
  stateData: JSON.stringify({ step: 1, context: {} }),
  active: true,
  expiresAt: Date.now() + 3600000 // 1 hour
});

// Get session
const session = await memory.getSession('session-abc');

// Update session state
await memory.updateSessionState('session-abc', JSON.stringify({
  step: 2,
  context: { user: 'alice' }
}));

// End session
await memory.endSession('session-abc');

// Clean up expired sessions
await memory.pruneExpiredSessions();
```

**Settings Operations:**
```typescript
// Set setting
await memory.setSetting('network.maxPeers', '10', 'network');
await memory.setSetting('llm.defaultModel', 'gpt-4', 'llm');

// Get setting
const maxPeers = await memory.getSetting('network.maxPeers');

// List settings by category
const networkSettings = await memory.listSettings('network');
```

**Analytics:**
```typescript
// Task analytics
const taskStats = await memory.getTaskAnalytics();
console.log(`Total tasks: ${taskStats.totalTasks}`);
console.log(`Success rate: ${taskStats.successRate * 100}%`);
console.log(`Avg completion time: ${taskStats.avgCompletionTime}ms`);
console.log(`By status:`, taskStats.byStatus);

// Network analytics
const networkStats = await memory.getNetworkAnalytics();
console.log(`Total peers: ${networkStats.totalPeers}`);
console.log(`Online peers: ${networkStats.onlinePeers}`);
console.log(`Avg trust score: ${networkStats.avgTrustScore}`);
console.log(`Top performers:`, networkStats.topPerformers);
```

**Cleanup:**
```typescript
await memory.close(); // Close database connection
```

---

## 🚀 Integration Example

### Main Server Integration

```typescript
import { NetworkCredentialsManager, NetworkDiscoveryService } from './network-identity.js';
import { ChannelManager } from './communication-channels.js';
import { MemoryManager, TaskStatus, TaskPriority } from './memory-system.js';

// 1. Initialize memory
const memory = new MemoryManager('./data');
await memory.initialize();

// 2. Generate network identity
const credManager = NetworkCredentialsManager.getInstance();
const myCard = await credManager.generateNetworkCard({
  name: 'Postcog-Alpha',
  protocols: ['sampling', 'prompts', 'tools', 'resources', 'roots', 'elicitation'],
  models: ['gpt-4', 'claude-3-opus', 'gemini-pro'],
  tools: ['code-review', 'research', 'workflow'],
  maxConnections: 10
});

// 3. Start discovery service
const discovery = new NetworkDiscoveryService();
discovery.on('peer-discovered', async (card) => {
  console.log(`📡 Discovered peer: ${card.name}`);
  
  // Verify credentials
  if (credManager.verifyCredentials(card)) {
    // Register in memory
    await memory.upsertPeer({
      peerId: card.id,
      cardData: JSON.stringify(card),
      trustScore: 0.5, // Initial trust
      lastSeen: Date.now(),
      totalTasks: 0,
      successfulTasks: 0,
      failedTasks: 0,
      avgResponseTime: 0,
      capabilities: JSON.stringify(card.capabilities.protocols),
      status: 'online'
    });
    
    // Connect via P2P channel
    await channelManager.connectToPeer(card);
  }
});
await discovery.startBroadcast(myCard);

// 4. Start P2P channel manager
const channelManager = new ChannelManager(myCard);
await channelManager.startServer();

// 5. Listen for task requests
channelManager.on('peer-connected', (card) => {
  const channel = channelManager.getChannel(card.id)!;
  
  channel.on('message:TASK_REQUEST', async (msg) => {
    const { task, deadline } = msg.payload;
    
    // Create task in memory
    const taskRecord = await memory.createTask({
      id: msg.id,
      description: task,
      status: TaskStatus.IN_PROGRESS,
      priority: TaskPriority.NORMAL,
      createdBy: msg.from,
      assignedPeer: myCard.id,
      deadline
    });
    
    // Execute task (example: call LLM)
    try {
      const result = await executeTask(task);
      
      // Update memory
      await memory.updateTask(msg.id, {
        status: TaskStatus.COMPLETED,
        result,
        completedAt: Date.now()
      });
      
      // Send response
      await channel.send(MessageType.TASK_RESPONSE, {
        result,
        success: true
      }, msg.id);
      
      // Update peer trust score
      const responseTime = Date.now() - msg.timestamp;
      await memory.updatePeerTrustScore(msg.from, true, responseTime);
      
    } catch (error: any) {
      // Update memory
      await memory.updateTask(msg.id, {
        status: TaskStatus.FAILED,
        error: error.message
      });
      
      // Send error response
      await channel.send(MessageType.TASK_RESPONSE, {
        error: error.message,
        success: false
      }, msg.id);
      
      // Update peer trust score
      const responseTime = Date.now() - msg.timestamp;
      await memory.updatePeerTrustScore(msg.from, false, responseTime);
    }
  });
});

// 6. Delegate task to best peer
async function delegateTask(description: string): Promise<any> {
  // Get online peers sorted by trust score
  const peers = await memory.listPeers('online');
  
  if (peers.length === 0) {
    throw new Error('No peers available');
  }
  
  // Select best peer (highest trust score)
  const bestPeer = peers[0];
  const peerCard = JSON.parse(bestPeer.cardData);
  
  // Get channel
  const channel = channelManager.getChannel(bestPeer.peerId);
  if (!channel) {
    throw new Error('Channel not available');
  }
  
  // Create task in memory
  const taskId = `task-${Date.now()}`;
  await memory.createTask({
    id: taskId,
    description,
    status: TaskStatus.PENDING,
    priority: TaskPriority.NORMAL,
    createdBy: myCard.id,
    assignedPeer: bestPeer.peerId
  });
  
  // Send request
  const startTime = Date.now();
  const response = await channel.request(MessageType.TASK_REQUEST, {
    task: description,
    deadline: Date.now() + 60000
  }, 60000);
  
  const responseTime = Date.now() - startTime;
  
  // Update task and peer trust
  if (response.success) {
    await memory.updateTask(taskId, {
      status: TaskStatus.COMPLETED,
      result: response.result,
      completedAt: Date.now()
    });
    await memory.updatePeerTrustScore(bestPeer.peerId, true, responseTime);
  } else {
    await memory.updateTask(taskId, {
      status: TaskStatus.FAILED,
      error: response.error
    });
    await memory.updatePeerTrustScore(bestPeer.peerId, false, responseTime);
  }
  
  return response.result;
}

// 7. Periodic maintenance
setInterval(async () => {
  await discovery.pruneStalePeers(); // Remove stale mDNS peers
  await memory.pruneOfflinePeers(); // Mark offline peers in DB
  await memory.pruneExpiredSessions(); // Clean up old sessions
}, 60000); // Every minute
```

---

## 🔐 Security Considerations

### 1. Credential Verification
```typescript
// Always verify credentials before establishing trust
if (!credManager.verifyCredentials(remoteCard)) {
  console.warn(`⚠️ Invalid credentials from ${remoteCard.name}`);
  return; // Reject connection
}
```

### 2. Trust Score Management
- Initial trust: `0.5`
- Success increases trust: `successRate * (1 - responseTimePenalty)`
- Failure decreases trust automatically
- Monitor trust score before delegation:

```typescript
const peer = await memory.getPeer(peerId);
if (peer.trustScore < 0.3) {
  console.warn(`⚠️ Low trust score for ${peerId}: ${peer.trustScore}`);
  // Use alternative peer or ask user
}
```

### 3. Rate Limiting (TODO)
Add rate limiting to prevent abuse:
- Max tasks per peer per minute
- Max message rate per channel
- Connection throttling

### 4. Encryption (TODO)
Future enhancement:
- TLS/mTLS for WebSocket channels
- Message signing with Ed25519 private keys
- Encrypted task payloads

---

## 📊 Monitoring & Analytics

### Real-time Metrics

```typescript
// Channel statistics
const channelStats = channelManager.getStats();
console.log(`Active channels: ${channelStats.activeChannels}`);

// Task analytics
const taskStats = await memory.getTaskAnalytics();
console.log(`Success rate: ${taskStats.successRate * 100}%`);

// Network health
const networkStats = await memory.getNetworkAnalytics();
console.log(`Avg trust score: ${networkStats.avgTrustScore}`);
```

### Expose MCP Tools (TODO)

```typescript
// Add to MCP server tool handlers:
server.setRequestHandler('tools/call', async (request) => {
  switch (request.params.name) {
    case 'network/get_topology':
      return discovery.getNetworkTopology();
      
    case 'network/get_peers':
      return await memory.listPeers();
      
    case 'network/delegate_task':
      return await delegateTask(request.params.arguments.task);
      
    case 'network/get_analytics':
      return {
        tasks: await memory.getTaskAnalytics(),
        network: await memory.getNetworkAnalytics(),
        channels: channelManager.getStats()
      };
  }
});
```

---

## 🧪 Testing

### Unit Tests

```bash
# Test network identity
npm test -- network-identity.test.ts

# Test communication channels
npm test -- communication-channels.test.ts

# Test memory system
npm test -- memory-system.test.ts
```

### Integration Test

```bash
# Start multiple Postcog instances on different ports
POSTCOG_PORT=8001 npm start &
POSTCOG_PORT=8002 npm start &
POSTCOG_PORT=8003 npm start &

# Verify discovery
# Check peer connections
# Delegate cross-agent tasks
```

---

## 🛣️ Roadmap

### Completed ✅
- [x] Network identity with cryptographic credentials
- [x] mDNS/DNS-SD peer discovery
- [x] WebSocket P2P communication channels
- [x] SQLite memory system with tasks, peers, sessions, settings
- [x] Trust score calculation
- [x] Request-response patterns
- [x] Broadcast/multicast messaging

### Next Steps 🚧
- [ ] Integrate into main `postcog-agent.ts` server
- [ ] Add MCP protocol endpoints for network management
- [ ] TLS/mTLS encryption for channels
- [ ] Message signing with Ed25519 private keys
- [ ] Rate limiting and abuse prevention
- [ ] Network topology visualization dashboard
- [ ] Advanced task delegation strategies (load balancing, capability matching)
- [ ] Multi-agent workflow orchestration (DAG execution)
- [ ] Consensus protocols for distributed decision-making
- [ ] Federation with external MCP servers

---

## 📚 References

- **mDNS/DNS-SD**: RFC 6762, RFC 6763
- **WebSocket Protocol**: RFC 6455
- **Ed25519**: RFC 8032 (EdDSA signature scheme)
- **SQLite**: https://www.sqlite.org/
- **Model Context Protocol**: https://modelcontextprotocol.io/

---

## 🤝 Contributing

When extending the network system:

1. **Add types** to interfaces (TypeScript strict mode)
2. **Update schema** in `memory-system.ts` if adding DB tables
3. **Document** new message types in `communication-channels.ts`
4. **Test** with multiple Postcog instances
5. **Monitor** trust scores and peer behavior
6. **Log** all network events for debugging

---

**Built with ❤️ for distributed cognitive intelligence**
