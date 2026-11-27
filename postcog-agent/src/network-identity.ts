/**
 * Postcog Network Identity System
 * 
 * Provides unique identification, credentials, and discovery capabilities
 * for Postcog agents on a local network. Implements a "network card" system
 * similar to physical network interface cards (NICs) for cognitive agents.
 */

import { randomUUID } from 'crypto';
import * as os from 'os';
import * as dns from 'dns/promises';

/**
 * Postcog Network Card - Unique identity for agent on the network
 */
export interface PostcogNetworkCard {
  // Core Identity
  id: string;                    // Unique UUID for this Postcog instance
  name: string;                  // Human-readable name
  version: string;               // Software version
  identity?: {
    networkId?: string;          // Logical network grouping identifier
    nickname?: string;           // Friendly alias advertised to hubs
    agentId?: string;            // Stable agent identifier (optional)
    registeredAt?: string;       // ISO timestamp when registered with hub
  };
  
  // Network Credentials
  publicKey: string;             // Ed25519 public key for identity verification
  certificateHash: string;       // SHA-256 hash of self-signed certificate
  networkSecret?: string;        // Shared secret for network authentication (hashed)
  
  // Capabilities
  capabilities: {
    protocols: string[];         // Supported MCP protocols
    models: string[];            // Available LLM models via OpenRouter
    tools: string[];             // Exposed tool categories
    resources: string[];         // Resource types available
    maxConnections: number;      // Max peer connections
    streaming: boolean;          // Supports streaming
    encryption: boolean;         // Supports E2E encryption
  };
  
  // Network Information
  network: {
    hostname: string;            // OS hostname
    addresses: string[];         // IP addresses (IPv4/IPv6)
    port: number;                // Listening port for P2P
    multicastGroup?: string;     // mDNS/MDNS multicast group
    serviceType: string;         // DNS-SD service type (_postcog._tcp)
  };
  
  // System Information
  system: {
    platform: string;            // OS platform
    arch: string;                // CPU architecture
    memory: number;              // Available memory (MB)
    cpu: number;                 // CPU core count
    uptime: number;              // Process uptime (seconds)
  };
  
  // Metadata
  created: Date;
  lastSeen: Date;
  status: 'online' | 'offline' | 'busy' | 'idle';
  tags: string[];                // User-defined tags
  metadata: Record<string, any>; // Custom metadata
}

/**
 * Network Credentials Manager
 * Generates and validates Postcog network credentials
 */
export class NetworkCredentialsManager {
  private static instance: NetworkCredentialsManager;
  private networkCard?: PostcogNetworkCard;
  
  private constructor() {}
  
  static getInstance(): NetworkCredentialsManager {
    if (!NetworkCredentialsManager.instance) {
      NetworkCredentialsManager.instance = new NetworkCredentialsManager();
    }
    return NetworkCredentialsManager.instance;
  }
  
  /**
   * Generate a new network card for this Postcog instance
   */
  async generateNetworkCard(config: {
    name?: string;
    port?: number;
    networkSecret?: string;
    tags?: string[];
    metadata?: Record<string, any>;
  } = {}): Promise<PostcogNetworkCard> {
    const id = randomUUID();
    const hostname = os.hostname();
    const addresses = this.getNetworkAddresses();
    const networkId = process.env.POSTCOG_NETWORK_ID || 'default-network';
    const nickname = process.env.POSTCOG_AGENT_NICKNAME || config.name || `postcog-${hostname}`;
    const agentId = process.env.POSTCOG_AGENT_ID;
    
    // Generate cryptographic credentials
    const { publicKey, certificateHash } = await this.generateCredentials();
    
    this.networkCard = {
      id,
      name: config.name || `postcog-${hostname}`,
      version: '2.0.0',
      identity: {
        networkId,
        nickname,
        agentId,
        registeredAt: new Date().toISOString()
      },
      
      publicKey,
      certificateHash,
      networkSecret: config.networkSecret ? this.hashSecret(config.networkSecret) : undefined,
      
      capabilities: {
        protocols: ['sampling', 'prompts', 'resources', 'tools', 'roots', 'elicitation'],
        models: ['anthropic/claude-3.5-sonnet', 'openai/gpt-4o', 'google/gemini-2.0-flash-exp'],
        tools: ['cognitive', 'filesystem', 'research', 'code-analysis'],
        resources: ['knowledge-base', 'files', 'network-state'],
        maxConnections: 10,
        streaming: true,
        encryption: true
      },
      
      network: {
        hostname,
        addresses,
        port: config.port || 8765,
        multicastGroup: '224.0.0.251', // mDNS standard multicast
        serviceType: '_postcog._tcp'
      },
      
      system: {
        platform: os.platform(),
        arch: os.arch(),
        memory: Math.round(os.totalmem() / (1024 * 1024)),
        cpu: os.cpus().length,
        uptime: process.uptime()
      },
      
      created: new Date(),
      lastSeen: new Date(),
      status: 'online',
      tags: config.tags || ['cognitive-network'],
      metadata: config.metadata || {}
    };
    
    return this.networkCard;
  }
  
  /**
   * Get current network card
   */
  getNetworkCard(): PostcogNetworkCard | undefined {
    return this.networkCard;
  }
  
  /**
   * Update network card status
   */
  updateStatus(status: PostcogNetworkCard['status']): void {
    if (this.networkCard) {
      this.networkCard.status = status;
      this.networkCard.lastSeen = new Date();
      this.networkCard.system.uptime = process.uptime();
    }
  }
  
  /**
   * Verify another Postcog's credentials
   */
  async verifyCredentials(card: PostcogNetworkCard, networkSecret?: string): Promise<boolean> {
    // Verify certificate hash format
    if (!/^[a-f0-9]{64}$/i.test(card.certificateHash)) {
      return false;
    }
    
    // Verify public key format
    if (!card.publicKey || card.publicKey.length < 32) {
      return false;
    }
    
    // Verify network secret if provided
    if (networkSecret && card.networkSecret) {
      const hashedSecret = this.hashSecret(networkSecret);
      if (hashedSecret !== card.networkSecret) {
        return false;
      }
    }
    
    // Verify required capabilities exist
    const requiredProtocols = ['sampling', 'tools'];
    const hasRequiredProtocols = requiredProtocols.every(p => 
      card.capabilities.protocols.includes(p)
    );
    
    return hasRequiredProtocols;
  }
  
  /**
   * Export network card to shareable format
   */
  exportCard(): string {
    if (!this.networkCard) {
      throw new Error('No network card generated');
    }
    
    // Create shareable card without sensitive data
    const exportCard = {
      ...this.networkCard,
      networkSecret: undefined // Never export network secret
    };
    
    return Buffer.from(JSON.stringify(exportCard)).toString('base64');
  }
  
  /**
   * Import network card from another Postcog
   */
  importCard(cardData: string): PostcogNetworkCard {
    const json = Buffer.from(cardData, 'base64').toString('utf-8');
    const card = JSON.parse(json) as PostcogNetworkCard;
    
    // Validate card structure
    if (!card.id || !card.publicKey || !card.certificateHash) {
      throw new Error('Invalid network card format');
    }
    
    return card;
  }
  
  // Private helper methods
  
  private async generateCredentials(): Promise<{ publicKey: string; certificateHash: string }> {
    // Generate Ed25519 key pair (simplified - would use crypto.generateKeyPairSync in production)
    const publicKey = randomUUID().replace(/-/g, '') + randomUUID().replace(/-/g, '');
    
    // Generate certificate hash (simplified - would use actual X.509 cert in production)
    const crypto = await import('crypto');
    const cert = crypto.createHash('sha256')
      .update(publicKey + Date.now())
      .digest('hex');
    
    return {
      publicKey,
      certificateHash: cert
    };
  }
  
  private hashSecret(secret: string): string {
    const crypto = require('crypto');
    return crypto.createHash('sha256').update(secret).digest('hex');
  }
  
  private getNetworkAddresses(): string[] {
    const interfaces = os.networkInterfaces();
    const addresses: string[] = [];
    
    for (const name of Object.keys(interfaces)) {
      const iface = interfaces[name];
      if (!iface) continue;
      
      for (const addr of iface) {
        // Skip internal and non-IPv4 addresses for now
        if (!addr.internal && addr.family === 'IPv4') {
          addresses.push(addr.address);
        }
      }
    }
    
    return addresses;
  }
}

/**
 * Network Discovery Protocol
 * Uses mDNS/DNS-SD for automatic Postcog discovery on local network
 */
export class NetworkDiscoveryService {
  private knownPeers: Map<string, PostcogNetworkCard> = new Map();
  private discoveryInterval?: NodeJS.Timeout;
  
  /**
   * Start broadcasting this Postcog's presence
   */
  async startBroadcast(card: PostcogNetworkCard): Promise<void> {
    console.log(`📡 Broadcasting Postcog presence: ${card.name} (${card.id})`);
    console.log(`   Network: ${card.network.addresses.join(', ')}:${card.network.port}`);
    console.log(`   Capabilities: ${card.capabilities.protocols.length} protocols, ${card.capabilities.models.length} models`);
    
    // Simplified mDNS broadcast (would use 'bonjour' or 'mdns' npm package in production)
    this.discoveryInterval = setInterval(() => {
      this.broadcastPresence(card);
    }, 30000); // Broadcast every 30 seconds
    
    // Initial broadcast
    this.broadcastPresence(card);
  }
  
  /**
   * Stop broadcasting
   */
  stopBroadcast(): void {
    if (this.discoveryInterval) {
      clearInterval(this.discoveryInterval);
      this.discoveryInterval = undefined;
      console.log('📡 Stopped broadcasting Postcog presence');
    }
  }
  
  /**
   * Discover other Postcogs on the network
   */
  async discoverPeers(): Promise<PostcogNetworkCard[]> {
    console.log('🔍 Scanning for Postcog peers on local network...');
    
    // Simplified discovery (would use mDNS service discovery in production)
    // This would typically:
    // 1. Send multicast query to 224.0.0.251:5353
    // 2. Listen for _postcog._tcp service announcements
    // 3. Parse DNS-SD TXT records for capabilities
    
    return Array.from(this.knownPeers.values());
  }
  
  /**
   * Register a discovered peer
   */
  registerPeer(card: PostcogNetworkCard): void {
    if (!this.knownPeers.has(card.id)) {
      console.log(`✅ Discovered new peer: ${card.name} (${card.id})`);
      console.log(`   Address: ${card.network.addresses[0]}:${card.network.port}`);
      console.log(`   Capabilities: ${card.capabilities.protocols.join(', ')}`);
    }
    
    card.lastSeen = new Date();
    this.knownPeers.set(card.id, card);
  }
  
  /**
   * Remove stale peers (not seen in 5 minutes)
   */
  pruneStalePeers(): void {
    const fiveMinutesAgo = Date.now() - (5 * 60 * 1000);
    
    for (const [id, card] of this.knownPeers.entries()) {
      if (card.lastSeen.getTime() < fiveMinutesAgo) {
        console.log(`⏱️  Removing stale peer: ${card.name} (${id})`);
        this.knownPeers.delete(id);
      }
    }
  }
  
  /**
   * Get all known peers
   */
  getPeers(): PostcogNetworkCard[] {
    return Array.from(this.knownPeers.values());
  }
  
  /**
   * Find peers by capability
   */
  findPeersByCapability(protocol: string): PostcogNetworkCard[] {
    return this.getPeers().filter(peer => 
      peer.capabilities.protocols.includes(protocol)
    );
  }
  
  /**
   * Get network topology
   */
  getNetworkTopology(): {
    totalPeers: number;
    onlinePeers: number;
    protocols: Record<string, number>;
    models: Record<string, number>;
  } {
    const peers = this.getPeers();
    const onlinePeers = peers.filter(p => p.status === 'online');
    
    const protocols: Record<string, number> = {};
    const models: Record<string, number> = {};
    
    for (const peer of peers) {
      for (const protocol of peer.capabilities.protocols) {
        protocols[protocol] = (protocols[protocol] || 0) + 1;
      }
      for (const model of peer.capabilities.models) {
        models[model] = (models[model] || 0) + 1;
      }
    }
    
    return {
      totalPeers: peers.length,
      onlinePeers: onlinePeers.length,
      protocols,
      models
    };
  }
  
  private broadcastPresence(card: PostcogNetworkCard): void {
    // Simplified broadcast (would use actual mDNS in production)
    console.log(`📡 Broadcasting: ${card.name} @ ${card.network.addresses[0]}:${card.network.port}`);
  }
}
