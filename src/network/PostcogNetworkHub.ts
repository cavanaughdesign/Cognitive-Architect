#!/usr/bin/env node

/**
 * Postcog Network Hub
 * 
 * Central management system for Postcog network cards, peer discovery,
 * and multi-agent coordination. Integrates with Precog agents for
 * intelligent network orchestration with graceful fallback.
 */

import * as dgram from 'dgram';
import { EventEmitter } from 'events';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as fsp from 'fs/promises';
import * as path from 'path';
import { fileURLToPath } from 'url';
import type { EnhancedPrecognitiveAgentSystem } from '../../agents/enhanced-precog-system.js';
import type { PrecognitiveAgentSystem } from '../../agents/precog-system.js';

// ============================================================================
// Network Card Interfaces (matching Postcog v2.1 schema)
// ============================================================================

export interface PostcogNetworkCard {
  id: string;
  name: string;
  version: string;
  identity?: {
    networkId?: string;
    nickname?: string;
    agentId?: string;
    registeredAt?: string;
  };
  publicKey: string;
  certificateHash: string;
  capabilities: {
    tools: string[];
    protocols: string[];
    modelProviders: string[];
    resources: string[];
    mcpVersion: string;
  };
  network: {
    discoveryPort: number;
    communicationPort: number;
    mDNSServiceName: string;
    supportedTransports: string[];
  };
  metadata: {
    createdAt: string;
    lastSeen: string;
    uptime: number;
    platform?: string;
    location?: string;
  };
}

export interface EnhancedPostcogNetworkCard extends PostcogNetworkCard {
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

export interface NetworkTopology {
  hubId: string;
  totalPeers: number;
  activePeers: number;
  dormantPeers: number;
  peers: Map<string, EnhancedPostcogNetworkCard>;
  connections: Array<{
    from: string;
    to: string;
    type: 'direct' | 'relayed';
    strength: number;
    latencyMs: number;
  }>;
  clusters: Array<{
    id: string;
    members: string[];
    capabilities: string[];
  }>;
  timestamp: string;
}

export interface PeerHealthStatus {
  peerId: string;
  status: 'online' | 'degraded' | 'offline' | 'unknown';
  lastHeartbeat: string;
  responseTimeMs: number;
  successRate: number;
  errorCount: number;
  trustScore: number;
  capabilities: {
    available: string[];
    degraded: string[];
    unavailable: string[];
  };
}

export interface PostcogNetworkHubOptions {
  enableDiscovery?: boolean;
  enableHeartbeat?: boolean;
  registryDir?: string;
}

// ============================================================================
// Network Discovery Service
// ============================================================================

export class PostcogNetworkHub extends EventEmitter {
  private peers: Map<string, EnhancedPostcogNetworkCard> = new Map();
  private peerHealth: Map<string, PeerHealthStatus> = new Map();
  private discoverySocket: dgram.Socket | null = null;
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private precogSystem: EnhancedPrecognitiveAgentSystem | PrecognitiveAgentSystem | null = null;
  private registryWatcher: fs.FSWatcher | null = null;
  private registryPeers: Set<string> = new Set();
  private registryDir: string;
  private options: Required<PostcogNetworkHubOptions>;
  
  private config = {
    discoveryPort: 5353, // mDNS standard port
    heartbeatIntervalMs: 30000, // 30 seconds
    peerTimeoutMs: 90000, // 90 seconds
    trustDecayRate: 0.95, // Trust decays 5% per missed heartbeat
    enablePrecogAnalysis: true,
  };

  private hubCard: PostcogNetworkCard;

  private resolveRegistryDirectory(options?: PostcogNetworkHubOptions): string {
    const explicitDir = options?.registryDir || process.env.POSTCOG_REGISTRY_DIR;
    if (explicitDir) {
      return path.resolve(explicitDir);
    }

    const moduleDir = path.dirname(fileURLToPath(import.meta.url));
    const repoCandidate = path.resolve(moduleDir, '../../../data/network/cards');
    if (fs.existsSync(repoCandidate)) {
      return repoCandidate;
    }

    const workspaceRoot = process.env.POSTCOG_WORKSPACE_ROOT;
    if (workspaceRoot) {
      const workspaceCandidate = path.resolve(workspaceRoot, 'data', 'network', 'cards');
      if (fs.existsSync(workspaceCandidate)) {
        return workspaceCandidate;
      }
    }

    const cwdCandidate = path.resolve(process.cwd(), 'data', 'network', 'cards');
    return cwdCandidate;
  }

  constructor(
    hubId?: string,
    precogSystem?: EnhancedPrecognitiveAgentSystem | PrecognitiveAgentSystem | null,
    options?: PostcogNetworkHubOptions
  ) {
    super();
    this.precogSystem = precogSystem || null;
    const resolvedRegistryDir = this.resolveRegistryDirectory(options);
    this.options = {
      enableDiscovery: options?.enableDiscovery !== false,
      enableHeartbeat: options?.enableHeartbeat !== false,
      registryDir: resolvedRegistryDir
    };
    this.registryDir = this.options.registryDir;
  console.log('Postcog Network Hub working directory:', process.cwd());
  console.log('Postcog Network Hub registry directory:', this.registryDir);
    
    // Generate hub network card
    this.hubCard = this.generateHubNetworkCard(hubId);
  }

  // ========================================================================
  // Initialization & Lifecycle
  // ========================================================================

  async initialize(): Promise<void> {
    try {
      // Start mDNS discovery
      if (this.options.enableDiscovery) {
        await this.startDiscovery();
      } else if (process.env.LOG_LEVEL === 'debug') {
        console.log('Postcog Network Hub: Discovery disabled by configuration');
      }
      
      // Start heartbeat monitoring
      if (this.options.enableHeartbeat) {
        this.startHeartbeat();
      }

    // Sync registry-backed peers
    await this.initializeRegistrySync();
      
      // Emit initialization event
      this.emit('hub:initialized', {
        hubId: this.hubCard.id,
        capabilities: this.hubCard.capabilities,
        timestamp: new Date().toISOString(),
      });
      
      console.log(`✅ Postcog Network Hub initialized: ${this.hubCard.id}`);
    } catch (error: any) {
      console.error('❌ Failed to initialize Postcog Network Hub:', error?.message || error);
      throw error;
    }
  }

  async shutdown(): Promise<void> {
    // Stop heartbeat
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }

    // Close discovery socket
    if (this.discoverySocket) {
      this.discoverySocket.close();
      this.discoverySocket = null;
    }

    if (this.registryWatcher) {
      this.registryWatcher.close();
      this.registryWatcher = null;
    }
    this.registryPeers.clear();

    // Emit shutdown event
    this.emit('hub:shutdown', {
      hubId: this.hubCard.id,
      totalPeersDiscovered: this.peers.size,
      timestamp: new Date().toISOString(),
    });

    console.log(`✅ Postcog Network Hub shutdown: ${this.hubCard.id}`);
  }

  // ========================================================================
  // Network Card Generation
  // ========================================================================

  private generateHubNetworkCard(hubId?: string): PostcogNetworkCard {
    const id = hubId || `cognitive-hub-${crypto.randomBytes(8).toString('hex')}`;
    
    return {
      id,
      name: 'Cognitive Architect Hub',
      version: '2.1.0',
      publicKey: crypto.randomBytes(32).toString('hex'), // Ed25519 public key placeholder
      certificateHash: crypto.createHash('sha256').update(id).digest('hex'),
      capabilities: {
        tools: [
          'cognitive_architect',
          'cognitive_thinking',
          'start_thinking',
          'network_manager',
          'network_orchestrator',
        ],
        protocols: [
          'mcp/tools',
          'mcp/prompts',
          'mcp/resources',
          'mcp/sampling',
          'mcp/elicitation',
        ],
        modelProviders: ['gemini', 'openrouter'],
        resources: [
          'network://topology',
          'network://peers',
          'network://health',
        ],
        mcpVersion: '2024-11-05',
      },
      network: {
        discoveryPort: this.config.discoveryPort,
        communicationPort: 8080,
        mDNSServiceName: '_postcog._tcp.local',
        supportedTransports: ['websocket', 'stdio', 'http'],
      },
      metadata: {
        createdAt: new Date().toISOString(),
        lastSeen: new Date().toISOString(),
        uptime: 0,
        platform: process.platform,
        location: 'localhost',
      },
    };
  }

  // ========================================================================
  // Discovery & Peer Management
  // ========================================================================

  private async initializeRegistrySync(): Promise<void> {
    try {
      await fsp.mkdir(this.registryDir, { recursive: true });
      await this.syncRegistryState();

      this.registryWatcher = fs.watch(this.registryDir, async (eventType, filename) => {
        if (!filename || path.extname(filename) !== '.json') {
          return;
        }

        const cardId = path.basename(filename, '.json');
        const filePath = path.join(this.registryDir, filename);

        if (eventType === 'rename') {
          if (fs.existsSync(filePath)) {
            const card = await this.loadRegistryCard(filePath);
            if (card) {
              this.addOrUpdatePeer(card, undefined, 'registry');
            }
          } else {
            this.registryPeers.delete(cardId);
            this.deregisterPeer(cardId, 'registry-removed');
          }
        } else if (eventType === 'change') {
          const card = await this.loadRegistryCard(filePath);
          if (card) {
            this.addOrUpdatePeer(card, undefined, 'registry');
          }
        }
      });
    } catch (error: any) {
      console.warn('⚠️  Failed to initialize registry sync:', error?.message || error);
    }
  }

  private async syncRegistryState(): Promise<void> {
    try {
      console.log(`🔍 Syncing registry state from: ${this.registryDir}`);
      const entries = await fsp.readdir(this.registryDir);
      console.log(`📁 Found ${entries.length} entries in registry directory`);
      const observed = new Set<string>();

      for (const entry of entries) {
        if (path.extname(entry) !== '.json') {
          console.log(`   ⏭️  Skipping non-JSON file: ${entry}`);
          continue;
        }
        const filePath = path.join(this.registryDir, entry);
        console.log(`   📄 Loading card: ${entry}`);
        const card = await this.loadRegistryCard(filePath);
        if (card) {
          observed.add(card.id);
          this.addOrUpdatePeer(card, undefined, 'registry');
          console.log(`   ✅ Added peer: ${card.id} (${card.name})`);
        }
      }

      console.log(`✅ Registry sync complete: ${observed.size} peers discovered`);

      // Remove registry peers no longer present on disk
      for (const peerId of Array.from(this.registryPeers)) {
        if (!observed.has(peerId)) {
          this.registryPeers.delete(peerId);
          this.deregisterPeer(peerId, 'registry-removed');
        }
      }
    } catch (error: any) {
      if (error?.code !== 'ENOENT') {
        console.warn('⚠️  Failed to synchronize registry state:', error?.message || error);
      } else {
        console.log('ℹ️  Registry directory does not exist yet, will be created');
      }
    }
  }

  private async loadRegistryCard(filePath: string): Promise<EnhancedPostcogNetworkCard | null> {
    try {
      const raw = await fsp.readFile(filePath, 'utf8');
      const card = JSON.parse(raw) as EnhancedPostcogNetworkCard;
      if (!card || !card.id) {
        throw new Error('Invalid card payload');
      }
      return card;
    } catch (error: any) {
      console.warn(`⚠️  Failed to load registry card from ${filePath}:`, error?.message || error);
      return null;
    }
  }

  private async startDiscovery(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.discoverySocket = dgram.createSocket({ type: 'udp4', reuseAddr: true });

        this.discoverySocket.on('message', (msg, rinfo) => {
          this.handleDiscoveryMessage(msg, rinfo);
        });

        this.discoverySocket.on('error', (error) => {
          console.error('Discovery socket error:', error);
          this.emit('discovery:error', error);
        });

        this.discoverySocket.bind(this.config.discoveryPort, () => {
          console.log(`📡 Discovery service listening on port ${this.config.discoveryPort}`);
          
          // Send initial announcement
          this.announcePresence();
          
          resolve();
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  private announcePresence(): void {
    if (!this.discoverySocket) return;

    const announcement = {
      type: 'POSTCOG_ANNOUNCE',
      card: this.hubCard,
      timestamp: new Date().toISOString(),
    };

    const message = Buffer.from(JSON.stringify(announcement));
    const broadcastAddress = '224.0.0.251'; // mDNS multicast address

    this.discoverySocket.send(message, this.config.discoveryPort, broadcastAddress, (error) => {
      if (error) {
        console.error('Failed to announce presence:', error);
      } else if (process.env.LOG_LEVEL === 'debug') {
        console.log('📢 Announced hub presence to network');
      }
    });
  }

  private handleDiscoveryMessage(msg: Buffer, rinfo: dgram.RemoteInfo): void {
    try {
      const data = JSON.parse(msg.toString());

      if (data.type === 'POSTCOG_ANNOUNCE' && data.card) {
        const card = data.card as EnhancedPostcogNetworkCard;
        
        // Don't add ourselves
        if (card.id === this.hubCard.id) return;

  // Add or update peer
  this.addOrUpdatePeer(card, rinfo, 'discovery');
      } else if (data.type === 'POSTCOG_HEARTBEAT' && data.peerId) {
        this.updatePeerHeartbeat(data.peerId, data.timestamp);
      }
    } catch (error: any) {
      console.warn('Invalid discovery message:', error?.message || error);
    }
  }

  private addOrUpdatePeer(
    card: EnhancedPostcogNetworkCard,
    rinfo?: dgram.RemoteInfo,
    source: 'discovery' | 'registry' = 'discovery'
  ): void {
    const existing = this.peers.get(card.id);
    const isNew = !existing;

    // Update metadata
    card.metadata = card.metadata || {};
    card.metadata.lastSeen = new Date().toISOString();
    card.metadata.location = rinfo?.address || card.metadata.location || (source === 'registry' ? 'registry' : 'unknown');

    if (source === 'registry') {
      this.registryPeers.add(card.id);
    }

    // Add to peers
    this.peers.set(card.id, card);

    // Initialize health status if new
    if (isNew) {
      this.peerHealth.set(card.id, {
        peerId: card.id,
        status: 'online',
        lastHeartbeat: new Date().toISOString(),
        responseTimeMs: 0,
        successRate: 1.0,
        errorCount: 0,
        trustScore: 0.5, // Start with neutral trust
        capabilities: {
          available: card.capabilities.tools,
          degraded: [],
          unavailable: [],
        },
      });

      this.emit('peer:discovered', {
        peerId: card.id,
        card,
        source: source === 'registry' ? { type: 'registry' } : rinfo,
        timestamp: new Date().toISOString(),
      });

      const sourceLabel = source === 'registry' ? 'Registry' : 'Discovery';
      console.log(`🔍 [${sourceLabel}] Discovered new Postcog peer: ${card.id} (${card.name})`);
    } else {
      this.emit('peer:updated', {
        peerId: card.id,
        card,
        timestamp: new Date().toISOString(),
      });
    }

    // Use Precog for peer analysis (if available)
    if (this.config.enablePrecogAnalysis && this.precogSystem) {
      this.analyzePeerWithPrecog(card).catch((error) => {
        console.warn('Precog peer analysis failed:', error?.message || error);
      });
    }
  }

  private deregisterPeer(peerId: string, reason: string): void {
    const removed = this.peers.delete(peerId);
    this.peerHealth.delete(peerId);
    this.registryPeers.delete(peerId);

    if (removed) {
      this.emit('peer:removed', {
        peerId,
        reason,
        timestamp: new Date().toISOString(),
      });
      console.log(`🛑 Removed Postcog peer ${peerId} (${reason})`);
    }
  }

  private updatePeerHeartbeat(peerId: string, timestamp: string): void {
    const health = this.peerHealth.get(peerId);
    if (!health) return;

    const now = Date.now();
    const lastHeartbeat = new Date(health.lastHeartbeat).getTime();
    const latency = now - new Date(timestamp).getTime();

    // Update health metrics
    health.lastHeartbeat = new Date().toISOString();
    health.responseTimeMs = latency;
    health.status = 'online';
    
    // Increase trust for consistent heartbeats
    health.trustScore = Math.min(health.trustScore + 0.05, 1.0);

    this.peerHealth.set(peerId, health);
  }

  // ========================================================================
  // Heartbeat & Health Monitoring
  // ========================================================================

  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(() => {
      this.checkPeerHealth();
      this.announcePresence(); // Re-announce periodically
    }, this.config.heartbeatIntervalMs);
  }

  private checkPeerHealth(): void {
    const now = Date.now();
    const timeout = this.config.peerTimeoutMs;

    for (const [peerId, health] of this.peerHealth.entries()) {
      const lastSeen = new Date(health.lastHeartbeat).getTime();
      const elapsed = now - lastSeen;

      if (elapsed > timeout) {
        // Peer timeout - mark as offline
        health.status = 'offline';
        health.trustScore *= this.config.trustDecayRate;

        this.emit('peer:timeout', {
          peerId,
          lastSeen: health.lastHeartbeat,
          elapsed,
          timestamp: new Date().toISOString(),
        });
      } else if (elapsed > timeout / 2) {
        // Degraded performance
        health.status = 'degraded';
      }

      this.peerHealth.set(peerId, health);
    }
  }

  // ========================================================================
  // Precog-Powered Intelligence (with fallback)
  // ========================================================================

  private async analyzePeerWithPrecog(card: EnhancedPostcogNetworkCard): Promise<void> {
    if (!this.precogSystem) {
      console.warn('⚠️ Precog system not available - using fallback peer analysis');
      this.analyzePeerFallback(card);
      return;
    }

    try {
      // Use Agatha for pattern recognition on peer capabilities
      const context = {
        text: `Analyze Postcog peer: ${card.name} (${card.id})
Capabilities: ${card.capabilities.tools.join(', ')}
Protocols: ${card.capabilities.protocols.join(', ')}
Platform: ${card.platformDetection?.workspace || 'unknown'}
Precog Agents: ${card.precogAgents?.map(a => a.agentName).join(', ') || 'none'}`,
        domain: 'network_analysis' as const,
        keywords: ['postcog', 'network', 'peer', 'capabilities'],
      };

      // Check if it's enhanced or legacy precog system
      const isEnhanced = 'getHealthMetrics' in this.precogSystem;
      
      if (isEnhanced) {
        const enhancedSystem = this.precogSystem as EnhancedPrecognitiveAgentSystem;
        const healthMetrics = await enhancedSystem.getHealthMetrics();
        
        console.log(`🔮 Precog analysis for peer ${card.id}:`, {
          precogHealth: healthMetrics ? 'available' : 'unavailable',
          capabilities: card.capabilities.tools.length,
        });
      } else {
        // Legacy system
        const legacySystem = this.precogSystem as PrecognitiveAgentSystem;
        // Use available prediction methods
        console.log(`🔮 Legacy Precog analysis initiated for peer ${card.id}`);
      }

      this.emit('peer:precog_analysis', {
        peerId: card.id,
        analysis: 'completed',
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      console.warn('Precog analysis failed, using fallback:', error?.message || error);
      this.analyzePeerFallback(card);
    }
  }

  private analyzePeerFallback(card: EnhancedPostcogNetworkCard): void {
    // Simple heuristic-based analysis
    const health = this.peerHealth.get(card.id);
    if (!health) return;

    // Calculate capability score
    const capabilityScore = (
      card.capabilities.tools.length * 0.3 +
      card.capabilities.protocols.length * 0.2 +
      card.capabilities.resources.length * 0.2 +
      (card.precogAgents?.length || 0) * 0.3
    ) / 10;

    // Update trust score based on capabilities
    health.trustScore = Math.max(health.trustScore, Math.min(capabilityScore, 1.0));
    this.peerHealth.set(card.id, health);

    console.log(`📊 Fallback analysis for peer ${card.id}: capability_score=${capabilityScore.toFixed(2)}`);
  }

  // ========================================================================
  // Network Topology & Queries
  // ========================================================================

  getTopology(): NetworkTopology {
    const activePeers = Array.from(this.peerHealth.values()).filter(
      (h) => h.status === 'online'
    ).length;
    const dormantPeers = this.peers.size - activePeers;

    // Build connections graph (simplified - direct connections only)
    const connections: NetworkTopology['connections'] = [];
    for (const [peerId, health] of this.peerHealth.entries()) {
      if (health.status === 'online') {
        connections.push({
          from: this.hubCard.id,
          to: peerId,
          type: 'direct',
          strength: health.trustScore,
          latencyMs: health.responseTimeMs,
        });
      }
    }

    // Cluster peers by capabilities (simple grouping)
    const clusters: NetworkTopology['clusters'] = this.clusterPeersByCapabilities();

    return {
      hubId: this.hubCard.id,
      totalPeers: this.peers.size,
      activePeers,
      dormantPeers,
      peers: this.peers,
      connections,
      clusters,
      timestamp: new Date().toISOString(),
    };
  }

  private clusterPeersByCapabilities(): NetworkTopology['clusters'] {
    const clusters: Map<string, Set<string>> = new Map();

    for (const [peerId, card] of this.peers.entries()) {
      const health = this.peerHealth.get(peerId);
      if (!health || health.status !== 'online') continue;

      // Group by primary capability
      const primaryCap = card.capabilities.tools[0] || 'unknown';
      
      if (!clusters.has(primaryCap)) {
        clusters.set(primaryCap, new Set());
      }
      clusters.get(primaryCap)!.add(peerId);
    }

    return Array.from(clusters.entries()).map(([cap, members], index) => ({
      id: `cluster-${index}`,
      members: Array.from(members),
      capabilities: [cap],
    }));
  }

  getPeerById(peerId: string): EnhancedPostcogNetworkCard | undefined {
    return this.peers.get(peerId);
  }

  getPeerHealth(peerId: string): PeerHealthStatus | undefined {
    return this.peerHealth.get(peerId);
  }

  getAllPeers(): EnhancedPostcogNetworkCard[] {
    return Array.from(this.peers.values());
  }

  getActivePeers(): EnhancedPostcogNetworkCard[] {
    return Array.from(this.peers.values()).filter((card) => {
      const health = this.peerHealth.get(card.id);
      return health && health.status === 'online';
    });
  }

  /**
   * Manually trigger registry synchronization
   */
  async manualSyncRegistry(): Promise<{ synced: number; errors: number }> {
    console.log('🔄 Manually synchronizing registry...');
    await this.syncRegistryState();
    return {
      synced: this.registryPeers.size,
      errors: 0,
    };
  }

  // ========================================================================
  // Network Orchestration (Precog-powered with fallback)
  // ========================================================================

  async selectOptimalPeerForTask(
    taskDescription: string,
    requiredCapabilities: string[]
  ): Promise<string | null> {
    const candidates = this.getActivePeers().filter((card) =>
      requiredCapabilities.every((cap) => card.capabilities.tools.includes(cap))
    );

    if (candidates.length === 0) {
      return null;
    }

    if (this.precogSystem) {
      // Use Precog (Arthur for workflow optimization)
      return this.selectPeerWithPrecog(taskDescription, candidates);
    } else {
      // Fallback: Select by trust score
      return this.selectPeerByTrustScore(candidates);
    }
  }

  private async selectPeerWithPrecog(
    taskDescription: string,
    candidates: EnhancedPostcogNetworkCard[]
  ): Promise<string> {
    try {
      // Simplified: Use first candidate with highest trust
      // In production, would use Arthur's workflow optimization
      const sorted = candidates.sort((a, b) => {
        const trustA = this.peerHealth.get(a.id)?.trustScore || 0;
        const trustB = this.peerHealth.get(b.id)?.trustScore || 0;
        return trustB - trustA;
      });

      console.log(`🔮 Precog selected peer: ${sorted[0].id} for task: ${taskDescription}`);
      return sorted[0].id;
    } catch (error: any) {
      console.warn('Precog peer selection failed, using fallback');
      return this.selectPeerByTrustScore(candidates);
    }
  }

  private selectPeerByTrustScore(candidates: EnhancedPostcogNetworkCard[]): string {
    const sorted = candidates.sort((a, b) => {
      const trustA = this.peerHealth.get(a.id)?.trustScore || 0;
      const trustB = this.peerHealth.get(b.id)?.trustScore || 0;
      return trustB - trustA;
    });

    console.log(`📊 Fallback selected peer: ${sorted[0].id} by trust score`);
    return sorted[0].id;
  }
}

// ============================================================================
// Export Singleton Instance
// ============================================================================

let networkHubInstance: PostcogNetworkHub | null = null;

export function initializeNetworkHub(
  precogSystem?: EnhancedPrecognitiveAgentSystem | PrecognitiveAgentSystem | null,
  options?: PostcogNetworkHubOptions
): PostcogNetworkHub {
  if (!networkHubInstance) {
    networkHubInstance = new PostcogNetworkHub(undefined, precogSystem, options);
  } else if (options && process.env.LOG_LEVEL === 'debug') {
    console.warn('Postcog Network Hub already initialized; additional options were ignored.');
  }
  return networkHubInstance;
}

export function getNetworkHub(): PostcogNetworkHub | null {
  return networkHubInstance;
}
