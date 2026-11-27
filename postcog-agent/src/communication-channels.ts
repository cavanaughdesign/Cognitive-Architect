/**
 * Postcog P2P Communication Channels
 * 
 * WebSocket-based communication system for direct Postcog-to-Postcog
 * messaging, task delegation, and resource sharing on the network.
 */

import WebSocket, { WebSocketServer } from 'ws';
import { EventEmitter } from 'events';
import { IncomingMessage } from 'http';
import type { PostcogNetworkCard } from './network-identity.js';

/**
 * Channel Message Types
 */
export enum MessageType {
  // Connection Management
  HANDSHAKE = 'handshake',
  PING = 'ping',
  PONG = 'pong',
  DISCONNECT = 'disconnect',
  
  // Task Management
  TASK_REQUEST = 'task_request',
  TASK_RESPONSE = 'task_response',
  TASK_PROGRESS = 'task_progress',
  TASK_CANCEL = 'task_cancel',
  
  // Resource Sharing
  RESOURCE_QUERY = 'resource_query',
  RESOURCE_RESPONSE = 'resource_response',
  RESOURCE_UPDATE = 'resource_update',
  
  // Cognitive Coordination
  DELEGATION_REQUEST = 'delegation_request',
  DELEGATION_ACCEPT = 'delegation_accept',
  DELEGATION_REJECT = 'delegation_reject',
  
  // Network State
  STATE_SYNC = 'state_sync',
  TOPOLOGY_UPDATE = 'topology_update',
  
  // Broadcast
  BROADCAST = 'broadcast',
  MULTICAST = 'multicast'
}

/**
 * Channel Message Structure
 */
export interface ChannelMessage {
  id: string;                    // Unique message ID
  type: MessageType;             // Message type
  from: string;                  // Sender Postcog ID
  to?: string;                   // Recipient Postcog ID (undefined for broadcast)
  timestamp: number;             // Unix timestamp
  payload: any;                  // Message-specific payload
  encrypted?: boolean;           // Encryption flag
  signature?: string;            // Message signature for verification
  correlationId?: string;        // For request-response correlation
}

/**
 * Communication Channel between two Postcogs
 */
export class PostcogChannel extends EventEmitter {
  private ws?: WebSocket;
  private messageQueue: ChannelMessage[] = [];
  private isConnected = false;
  private heartbeatInterval?: NodeJS.Timeout;
  
  constructor(
    private localCard: PostcogNetworkCard,
    private remoteCard: PostcogNetworkCard
  ) {
    super();
  }
  
  /**
   * Establish connection to remote Postcog
   */
  async connect(): Promise<void> {
    const url = `ws://${this.remoteCard.network.addresses[0]}:${this.remoteCard.network.port}`;
    
    return new Promise((resolve, reject) => {
      console.log(`🔌 Connecting to ${this.remoteCard.name} @ ${url}...`);
      
      this.ws = new WebSocket(url);
      
      this.ws.on('open', () => {
        console.log(`✅ Connected to ${this.remoteCard.name}`);
        this.isConnected = true;
        this.sendHandshake();
        this.startHeartbeat();
        this.flushMessageQueue();
        resolve();
      });
      
      this.ws.on('message', (data: Buffer) => {
        this.handleMessage(data);
      });
      
      this.ws.on('error', (error: Error) => {
        console.error(`❌ Channel error with ${this.remoteCard.name}:`, error.message);
        reject(error);
      });
      
      this.ws.on('close', () => {
        console.log(`🔌 Disconnected from ${this.remoteCard.name}`);
        this.isConnected = false;
        this.stopHeartbeat();
        this.emit('disconnect');
      });
    });
  }
  
  /**
   * Send message to remote Postcog
   */
  async send(type: MessageType, payload: any, correlationId?: string): Promise<string> {
    const message: ChannelMessage = {
      id: this.generateMessageId(),
      type,
      from: this.localCard.id,
      to: this.remoteCard.id,
      timestamp: Date.now(),
      payload,
      correlationId
    };
    
    if (this.isConnected && this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
      return message.id;
    } else {
      // Queue message if not connected
      this.messageQueue.push(message);
      return message.id;
    }
  }
  
  /**
   * Request-response pattern
   */
  async request(type: MessageType, payload: any, timeout = 30000): Promise<any> {
    const correlationId = this.generateMessageId();
    
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.off('response:' + correlationId, handler);
        reject(new Error(`Request timeout after ${timeout}ms`));
      }, timeout);
      
      const handler = (response: ChannelMessage) => {
        clearTimeout(timer);
        resolve(response.payload);
      };
      
      this.once('response:' + correlationId, handler);
      this.send(type, payload, correlationId);
    });
  }
  
  /**
   * Close connection
   */
  async disconnect(): Promise<void> {
    if (this.ws) {
      await this.send(MessageType.DISCONNECT, {});
      this.ws.close();
      this.stopHeartbeat();
    }
  }
  
  /**
   * Get connection status
   */
  getStatus(): {
    connected: boolean;
    remote: string;
    uptime: number;
    messagesSent: number;
    messagesReceived: number;
  } {
    return {
      connected: this.isConnected,
      remote: this.remoteCard.name,
      uptime: 0, // Would track actual uptime
      messagesSent: 0, // Would track actual count
      messagesReceived: 0
    };
  }
  
  // Private methods
  
  private sendHandshake(): void {
    this.send(MessageType.HANDSHAKE, {
      card: this.localCard,
      protocol: '1.0'
    });
  }
  
  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(() => {
      this.send(MessageType.PING, { timestamp: Date.now() });
    }, 15000); // Ping every 15 seconds
  }
  
  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = undefined;
    }
  }
  
  private flushMessageQueue(): void {
    while (this.messageQueue.length > 0 && this.isConnected) {
      const message = this.messageQueue.shift();
      if (message && this.ws) {
        this.ws.send(JSON.stringify(message));
      }
    }
  }
  
  private handleMessage(data: Buffer): void {
    try {
      const message: ChannelMessage = JSON.parse(data.toString());
      
      // Handle system messages
      switch (message.type) {
        case MessageType.PING:
          this.send(MessageType.PONG, { timestamp: Date.now() }, message.id);
          break;
          
        case MessageType.PONG:
          // Handle pong (measure latency, etc.)
          break;
          
        case MessageType.HANDSHAKE:
          console.log(`🤝 Handshake from ${message.from}`);
          this.emit('handshake', message.payload);
          break;
          
        case MessageType.DISCONNECT:
          this.disconnect();
          break;
          
        default:
          // Emit message for application handling
          if (message.correlationId) {
            this.emit('response:' + message.correlationId, message);
          } else {
            this.emit('message', message);
            this.emit('message:' + message.type, message);
          }
      }
    } catch (error: any) {
      console.error('Failed to parse message:', error.message);
    }
  }
  
  private generateMessageId(): string {
    return `${this.localCard.id}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

/**
 * Channel Manager - Manages multiple P2P channels
 */
export class ChannelManager extends EventEmitter {
  private channels: Map<string, PostcogChannel> = new Map();
  private server?: WebSocketServer;
  
  constructor(private localCard: PostcogNetworkCard) {
    super();
  }
  
  /**
   * Start WebSocket server to accept incoming connections
   */
  async startServer(): Promise<void> {
    const port = this.localCard.network.port;
    
    this.server = new WebSocketServer({ port });
    
    this.server.on('connection', (ws: WebSocket, req: IncomingMessage) => {
      console.log(`📥 Incoming connection from ${req.socket.remoteAddress}`);
      
      ws.on('message', (data: Buffer) => {
        try {
          const message: ChannelMessage = JSON.parse(data.toString());
          
          if (message.type === MessageType.HANDSHAKE) {
            const remoteCard = message.payload.card as PostcogNetworkCard;
            console.log(`🤝 Handshake from ${remoteCard.name} (${remoteCard.id})`);
            
            // Create channel for this peer
            const channel = new PostcogChannel(this.localCard, remoteCard);
            (channel as any).ws = ws; // Inject existing WebSocket
            (channel as any).isConnected = true;
            
            this.channels.set(remoteCard.id, channel);
            this.emit('peer-connected', remoteCard);
            
            // Forward messages to channel
            ws.on('message', (data: Buffer) => {
              (channel as any).handleMessage(data);
            });
          }
        } catch (error: any) {
          console.error('Failed to handle incoming connection:', error.message);
        }
      });
    });
    
    console.log(`🌐 Channel server listening on port ${port}`);
  }
  
  /**
   * Connect to a remote Postcog
   */
  async connectToPeer(remoteCard: PostcogNetworkCard): Promise<PostcogChannel> {
    // Check if already connected
    if (this.channels.has(remoteCard.id)) {
      return this.channels.get(remoteCard.id)!;
    }
    
    const channel = new PostcogChannel(this.localCard, remoteCard);
    await channel.connect();
    
    this.channels.set(remoteCard.id, channel);
    this.emit('peer-connected', remoteCard);
    
    return channel;
  }
  
  /**
   * Disconnect from a peer
   */
  async disconnectFromPeer(peerId: string): Promise<void> {
    const channel = this.channels.get(peerId);
    if (channel) {
      await channel.disconnect();
      this.channels.delete(peerId);
      this.emit('peer-disconnected', peerId);
    }
  }
  
  /**
   * Get channel to a specific peer
   */
  getChannel(peerId: string): PostcogChannel | undefined {
    return this.channels.get(peerId);
  }
  
  /**
   * Get all active channels
   */
  getChannels(): PostcogChannel[] {
    return Array.from(this.channels.values());
  }
  
  /**
   * Broadcast message to all connected peers
   */
  async broadcast(type: MessageType, payload: any): Promise<void> {
    const promises = Array.from(this.channels.values()).map(channel =>
      channel.send(type, payload)
    );
    await Promise.all(promises);
  }
  
  /**
   * Multicast to specific peers
   */
  async multicast(peerIds: string[], type: MessageType, payload: any): Promise<void> {
    const promises = peerIds
      .map(id => this.channels.get(id))
      .filter(channel => channel !== undefined)
      .map(channel => channel!.send(type, payload));
    
    await Promise.all(promises);
  }
  
  /**
   * Get channel statistics
   */
  getStats(): {
    activeChannels: number;
    totalPeers: number;
    channelStatus: Record<string, any>;
  } {
    const channelStatus: Record<string, any> = {};
    
    for (const [peerId, channel] of this.channels.entries()) {
      channelStatus[peerId] = channel.getStatus();
    }
    
    return {
      activeChannels: this.channels.size,
      totalPeers: this.channels.size,
      channelStatus
    };
  }
  
  /**
   * Shutdown all channels
   */
  async shutdown(): Promise<void> {
    console.log('Shutting down all channels...');
    
    const promises = Array.from(this.channels.values()).map(channel =>
      channel.disconnect()
    );
    
    await Promise.all(promises);
    
    if (this.server) {
      this.server.close();
    }
    
    this.channels.clear();
    console.log('All channels closed');
  }
}
