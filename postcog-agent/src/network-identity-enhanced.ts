/**
 * Enhanced Network Identity System with:
 * - Encryption keys for secure messaging
 * - Auto-discovery of tools and capabilities
 * - Platform/IDE detection
 * - Precog location tracking
 */

import { randomUUID, createCipheriv, createDecipheriv, randomBytes, createHash } from 'crypto';
import * as os from 'os';
import * as fs from 'fs/promises';
import * as path from 'path';
import { PostcogNetworkCard } from './network-identity.js';

/**
 * Platform/IDE detection result
 */
export interface PlatformDetection {
  ide?: 'vscode' | 'intellij' | 'pycharm' | 'webstorm' | 'vim' | 'emacs' | 'other';
  workspace?: string;
  languages: string[];
  frameworks: string[];
  buildTools: string[];
  containerized: boolean;
}

/**
 * Precog agent location
 */
export interface PrecogLocation {
  agentName: string;
  endpoint?: string;
  local: boolean;
  capabilities: string[];
  healthStatus: 'healthy' | 'degraded' | 'unavailable';
}

/**
 * Enhanced credentials with encryption
 */
export interface EnhancedCredentials {
  publicKey: string;
  certificateHash: string;
  networkSecret?: string;
  encryptionKey: string;        // AES-256 encryption key (hex)
  encryptionIV: string;         // AES-256 IV (hex)
}

/**
 * Enhanced Capabilities with auto-discovery
 */
export interface EnhancedCapabilities {
  protocols: string[];
  models: string[];            // OpenRouter + Ollama
  tools: string[];             // Auto-discovered from MCP
  resources: string[];
  maxConnections: number;
  streaming: boolean;
  encryption: boolean;
  platformDetection: PlatformDetection;
  precogAgents: PrecogLocation[];
  ollamaModels?: string[];     // Local Ollama models
}

/**
 * Platform Detection Utility
 */
export class PlatformDetector {
  /**
   * Detect IDE and platform from workspace
   */
  static async detectPlatform(workspaceRoot?: string): Promise<PlatformDetection> {
    const detection: PlatformDetection = {
      languages: [],
      frameworks: [],
      buildTools: [],
      containerized: false
    };

    if (!workspaceRoot) {
      workspaceRoot = process.cwd();
    }

    try {
      const files = await fs.readdir(workspaceRoot);
      
      // Detect IDE
      if (files.includes('.vscode')) {
        detection.ide = 'vscode';
        detection.workspace = workspaceRoot;
      } else if (files.includes('.idea')) {
        const ideaFiles = await fs.readdir(path.join(workspaceRoot, '.idea')).catch(() => []);
        if (ideaFiles.some(f => f.includes('pycharm'))) {
          detection.ide = 'pycharm';
        } else if (ideaFiles.some(f => f.includes('webstorm'))) {
          detection.ide = 'webstorm';
        } else {
          detection.ide = 'intellij';
        }
        detection.workspace = workspaceRoot;
      } else if (files.includes('.vimrc') || files.includes('.vim')) {
        detection.ide = 'vim';
      } else if (files.includes('.emacs') || files.includes('.emacs.d')) {
        detection.ide = 'emacs';
      }

      // Detect languages and frameworks
      if (files.includes('package.json')) {
        detection.languages.push('javascript', 'typescript');
        detection.buildTools.push('npm');
        
        const pkg = JSON.parse(await fs.readFile(path.join(workspaceRoot, 'package.json'), 'utf-8').catch(() => '{}'));
        if (pkg.dependencies) {
          if (pkg.dependencies.react) detection.frameworks.push('react');
          if (pkg.dependencies.vue) detection.frameworks.push('vue');
          if (pkg.dependencies.angular) detection.frameworks.push('angular');
          if (pkg.dependencies.express) detection.frameworks.push('express');
          if (pkg.dependencies.next) detection.frameworks.push('nextjs');
          if (pkg.dependencies['@modelcontextprotocol/sdk']) detection.frameworks.push('mcp');
        }
      }

      if (files.includes('yarn.lock')) detection.buildTools.push('yarn');
      if (files.includes('pnpm-lock.yaml')) detection.buildTools.push('pnpm');
      if (files.includes('pom.xml')) {
        detection.languages.push('java');
        detection.buildTools.push('maven');
      }
      if (files.includes('build.gradle') || files.includes('build.gradle.kts')) {
        detection.languages.push('java', 'kotlin');
        detection.buildTools.push('gradle');
      }
      if (files.includes('requirements.txt') || files.includes('setup.py') || files.includes('pyproject.toml')) {
        detection.languages.push('python');
        detection.buildTools.push('pip');
      }
      if (files.includes('Pipfile')) {
        detection.languages.push('python');
        detection.buildTools.push('pipenv');
      }
      if (files.includes('Cargo.toml')) {
        detection.languages.push('rust');
        detection.buildTools.push('cargo');
      }
      if (files.includes('go.mod')) {
        detection.languages.push('go');
        detection.buildTools.push('go');
      }

      // Check containerization
      detection.containerized = files.includes('Dockerfile') || 
                                 files.includes('docker-compose.yml') || 
                                 files.includes('docker-compose.yaml');

      // Deduplicate
      detection.languages = [...new Set(detection.languages)];
      detection.frameworks = [...new Set(detection.frameworks)];
      detection.buildTools = [...new Set(detection.buildTools)];

    } catch (error) {
      console.warn('Platform detection failed:', error);
    }

    return detection;
  }
}

/**
 * Precog Discovery Utility
 */
export class PrecogDiscovery {
  /**
   * Discover Precog agents (Agatha, Arthur, Dash)
   */
  static async discoverPrecogAgents(baseDir?: string): Promise<PrecogLocation[]> {
    const precogs: PrecogLocation[] = [];
    const precogPath = path.join(baseDir || process.cwd(), '..', 'agents');

    try {
      await fs.access(precogPath);
      
      const agents = [
        { name: 'Agatha', file: 'enhanced-precog-system.ts', capabilities: ['pattern-recognition', 'quality-standards', 'architectural-analysis'] },
        { name: 'Arthur', file: 'enhanced-precog-system.ts', capabilities: ['workflow-optimization', 'process-automation', 'efficiency-analysis'] },
        { name: 'Dash', file: 'enhanced-precog-system.ts', capabilities: ['technology-trends', 'innovation-tracking', 'future-prediction'] }
      ];

      for (const agent of agents) {
        try {
          await fs.access(path.join(precogPath, agent.file));
          precogs.push({
            agentName: agent.name,
            local: true,
            capabilities: agent.capabilities,
            healthStatus: 'healthy'
          });
        } catch {
          // Agent not found
        }
      }

      // Check Minority Report
      try {
        await fs.access(path.join(precogPath, 'minority-report.ts'));
        precogs.push({
          agentName: 'MinorityReport',
          local: true,
          capabilities: ['contrarian-analysis', 'alternative-perspectives', 'risk-identification'],
          healthStatus: 'healthy'
        });
      } catch {
        // Minority Report not found
      }

    } catch (error) {
      console.warn('Precog discovery failed:', error);
    }

    return precogs;
  }
}

/**
 * Enhanced Credentials Manager
 */
export class EnhancedCredentialsManager {
  /**
   * Generate enhanced credentials with encryption keys
   */
  static generateCredentials(id: string): EnhancedCredentials {
    // Generate Ed25519 public key (simplified)
    const publicKey = randomUUID().replace(/-/g, '') + randomUUID().replace(/-/g, '');
    
    // Generate certificate hash
    const certificate = createHash('sha256').update(publicKey + Date.now()).digest('hex');
    
    // Generate network secret
    const networkSecret = createHash('sha256').update(id + publicKey).digest('hex');
    
    // Generate AES-256 encryption key and IV
    const encryptionKey = randomBytes(32).toString('hex'); // 256-bit key
    const encryptionIV = randomBytes(16).toString('hex');  // 128-bit IV
    
    return {
      publicKey,
      certificateHash: certificate,
      networkSecret,
      encryptionKey,
      encryptionIV
    };
  }

  /**
   * Encrypt message using AES-256-CBC
   */
  static encryptMessage(message: string, encryptionKey: string, encryptionIV: string): string {
    try {
      const cipher = createCipheriv(
        'aes-256-cbc',
        Buffer.from(encryptionKey, 'hex'),
        Buffer.from(encryptionIV, 'hex')
      );
      let encrypted = cipher.update(message, 'utf-8', 'hex');
      encrypted += cipher.final('hex');
      return encrypted;
    } catch (error) {
      console.error('Encryption failed:', error);
      throw error;
    }
  }

  /**
   * Decrypt message using AES-256-CBC
   */
  static decryptMessage(encryptedMessage: string, encryptionKey: string, encryptionIV: string): string {
    try {
      const decipher = createDecipheriv(
        'aes-256-cbc',
        Buffer.from(encryptionKey, 'hex'),
        Buffer.from(encryptionIV, 'hex')
      );
      let decrypted = decipher.update(encryptedMessage, 'hex', 'utf-8');
      decrypted += decipher.final('utf-8');
      return decrypted;
    } catch (error) {
      console.error('Decryption failed:', error);
      throw error;
    }
  }

  /**
   * Verify credentials
   */
  static verifyCredentials(publicKey: string, certificateHash: string, networkSecret: string, id: string): boolean {
    try {
      const expectedSecret = createHash('sha256').update(id + publicKey).digest('hex');
      return networkSecret === expectedSecret && certificateHash.length === 64;
    } catch {
      return false;
    }
  }
}

/**
 * Tools and Capabilities Discovery
 */
export class CapabilitiesDiscovery {
  /**
   * Auto-discover tools from MCP server instance
   */
  static async discoverTools(mcpServer?: any): Promise<string[]> {
    const tools: string[] = [];
    
    // If MCP server instance provided, introspect its tools
    if (mcpServer && typeof mcpServer.getTools === 'function') {
      try {
        const mcpTools = await mcpServer.getTools();
        tools.push(...mcpTools.map((t: any) => t.name));
      } catch {
        // Fallback to default tools
      }
    }
    
    // Default cognitive tools
    if (tools.length === 0) {
      tools.push(
        'cognitive-architect',
        'cognitive-thinking',
        'start-thinking',
        'query-knowledge-base',
        'add-to-knowledge-base',
        'search-libraries',
        'fetch-documentation'
      );
    }
    
    return tools;
  }

  /**
   * Discover Ollama models if available
   */
  static async discoverOllamaModels(): Promise<string[]> {
    try {
      const response = await fetch('http://localhost:11434/api/tags', {
        method: 'GET',
        signal: AbortSignal.timeout(2000)
      });
      
      if (response.ok) {
        const data = await response.json();
        return data.models?.map((m: any) => m.name) || [];
      }
    } catch {
      // Ollama not available
    }
    
    return [];
  }

  /**
   * Build enhanced capabilities object
   */
  static async buildCapabilities(config: {
    protocols?: string[];
    models?: string[];
    maxConnections?: number;
    workspaceRoot?: string;
    mcpServer?: any;
  } = {}): Promise<EnhancedCapabilities> {
    // Auto-discover platform
    const platformDetection = await PlatformDetector.detectPlatform(config.workspaceRoot);
    
    // Auto-discover Precog agents
    const precogAgents = await PrecogDiscovery.discoverPrecogAgents(config.workspaceRoot);
    
    // Auto-discover tools
    const tools = await this.discoverTools(config.mcpServer);
    
    // Auto-discover Ollama models
    const ollamaModels = await this.discoverOllamaModels();
    
    return {
      protocols: config.protocols || ['sampling', 'prompts', 'resources', 'tools', 'roots', 'elicitation'],
      models: config.models || [
        'anthropic/claude-3.5-sonnet',
        'openai/gpt-4o',
        'google/gemini-2.0-flash-exp'
      ],
      tools,
      resources: ['knowledge-base', 'files', 'network-state'],
      maxConnections: config.maxConnections || 10,
      streaming: true,
      encryption: true,
      platformDetection,
      precogAgents,
      ollamaModels: ollamaModels.length > 0 ? ollamaModels : undefined
    };
  }
}

/**
 * Enhanced Network Card Builder
 */
export class EnhancedNetworkCardBuilder {
  /**
   * Build complete enhanced network card
   */
  static async build(config: {
    name?: string;
    port?: number;
    networkSecret?: string;
    workspaceRoot?: string;
    mcpServer?: any;
  } = {}): Promise<PostcogNetworkCard & { credentials: EnhancedCredentials; capabilities: EnhancedCapabilities }> {
    const id = randomUUID();
    const networkId = process.env.POSTCOG_NETWORK_ID || 'default-network';
    const nickname = process.env.POSTCOG_AGENT_NICKNAME || process.env.POSTCOG_AGENT_ID || config.name || `postcog-${os.hostname()}`;
    const agentId = process.env.POSTCOG_AGENT_ID;
    
    // Generate enhanced credentials
    const credentials = EnhancedCredentialsManager.generateCredentials(id);
    
    // Build enhanced capabilities
    const capabilities = await CapabilitiesDiscovery.buildCapabilities({
      workspaceRoot: config.workspaceRoot,
      mcpServer: config.mcpServer
    });
    
    // Get network addresses
    const interfaces = os.networkInterfaces();
    const addresses: string[] = [];
    for (const iface of Object.values(interfaces)) {
      if (iface) {
        for (const addr of iface) {
          if (!addr.internal && addr.family === 'IPv4') {
            addresses.push(addr.address);
          }
        }
      }
    }
    
    console.log('🔍 Enhanced Discovery Results:');
    console.log(`   Platform: ${capabilities.platformDetection.ide || 'unknown'}`);
    console.log(`   Languages: ${capabilities.platformDetection.languages.join(', ') || 'none'}`);
    console.log(`   Frameworks: ${capabilities.platformDetection.frameworks.join(', ') || 'none'}`);
    console.log(`   Precog agents: ${capabilities.precogAgents.length} found`);
    console.log(`   Ollama models: ${capabilities.ollamaModels?.length || 0} available`);
    console.log(`   Tools discovered: ${capabilities.tools.length}`);
    
    return {
      id,
      name: config.name || `postcog-${os.hostname()}`,
      version: '2.0.0',
      identity: {
        networkId,
        nickname,
        agentId,
        registeredAt: new Date().toISOString()
      },
      
      publicKey: credentials.publicKey,
      certificateHash: credentials.certificateHash,
      networkSecret: credentials.networkSecret,
      
      credentials,
      
      capabilities: {
        ...capabilities,
        protocols: capabilities.protocols,
        models: capabilities.models,
        tools: capabilities.tools,
        resources: capabilities.resources,
        maxConnections: capabilities.maxConnections,
        streaming: capabilities.streaming,
        encryption: capabilities.encryption
      },
      
      network: {
        hostname: os.hostname(),
        addresses,
        port: config.port || 8765,
        multicastGroup: '224.0.0.251',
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
      tags: ['cognitive-network', 'enhanced'],
      metadata: {
        platformDetection: capabilities.platformDetection,
        precogAgents: capabilities.precogAgents,
        ollamaAvailable: !!capabilities.ollamaModels
      }
    } as any;
  }
}
