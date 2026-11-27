import { EventEmitter } from 'events';
import { Logger } from '../utils/Logger.js';
import { PerformanceMetrics } from '../monitoring/PerformanceMetrics.js';

/**
 * MCP Server Instance Interface
 */
export interface MCPServerInstance {
  id: string;
  name: string;
  url: string;
  capabilities: string[];
  status: 'healthy' | 'degraded' | 'unhealthy' | 'offline';
  lastHealthCheck: Date;
  responseTime: number;
  successRate: number;
  currentLoad: number;
  maxLoad: number;
  version: string;
  metadata: Record<string, any>;
}

/**
 * MCP Request Interface
 */
export interface MCPRequest {
  id: string;
  method: string;
  params: any;
  requiredCapabilities: string[];
  priority: 'low' | 'medium' | 'high' | 'critical';
  timeout: number;
  retryPolicy: RetryPolicy;
  metadata: Record<string, any>;
}

/**
 * MCP Response Interface
 */
export interface MCPResponse {
  id: string;
  success: boolean;
  data?: any;
  error?: string;
  serverId: string;
  responseTime: number;
  metadata: Record<string, any>;
}

/**
 * Retry Policy Interface
 */
export interface RetryPolicy {
  maxRetries: number;
  backoffStrategy: 'linear' | 'exponential' | 'fixed';
  baseDelay: number;
  maxDelay: number;
  retryableErrors: string[];
}

/**
 * Load Balancing Strategy
 */
export type LoadBalancingStrategy = 
  | 'round-robin'
  | 'least-connections'
  | 'weighted-response-time'
  | 'capability-based'
  | 'adaptive-ml';

/**
 * Server Selection Criteria
 */
export interface ServerSelectionCriteria {
  requiredCapabilities: string[];
  preferredRegion?: string;
  maxResponseTime?: number;
  minSuccessRate?: number;
  excludeServers?: string[];
}

/**
 * Intelligent Load Balancer
 */
export class IntelligentLoadBalancer {
  private strategy: LoadBalancingStrategy;
  private roundRobinIndex: number = 0;
  private logger: Logger;
  private metrics: PerformanceMetrics;

  constructor(
    strategy: LoadBalancingStrategy = 'adaptive-ml',
    logger: Logger,
    metrics: PerformanceMetrics
  ) {
    this.strategy = strategy;
    this.logger = logger;
    this.metrics = metrics;
  }

  /**
   * Select optimal server for request
   */
  async selectServer(
    servers: MCPServerInstance[],
    request: MCPRequest
  ): Promise<MCPServerInstance | null> {
    const eligibleServers = this.filterEligibleServers(servers, {
      requiredCapabilities: request.requiredCapabilities,
      minSuccessRate: 0.8,
      maxResponseTime: request.timeout * 0.8
    });

    if (eligibleServers.length === 0) {
      this.logger.warn('No eligible servers found for request', { requestId: request.id });
      return null;
    }

    switch (this.strategy) {
      case 'round-robin':
        return this.roundRobinSelection(eligibleServers);
      case 'least-connections':
        return this.leastConnectionsSelection(eligibleServers);
      case 'weighted-response-time':
        return this.weightedResponseTimeSelection(eligibleServers);
      case 'capability-based':
        return this.capabilityBasedSelection(eligibleServers, request);
      case 'adaptive-ml':
        return await this.adaptiveMLSelection(eligibleServers, request);
      default:
        return this.roundRobinSelection(eligibleServers);
    }
  }

  /**
   * Filter servers based on criteria
   */
  private filterEligibleServers(
    servers: MCPServerInstance[],
    criteria: ServerSelectionCriteria
  ): MCPServerInstance[] {
    return servers.filter(server => {
      // Check health status
      if (server.status === 'offline' || server.status === 'unhealthy') {
        return false;
      }

      // Check required capabilities
      if (!criteria.requiredCapabilities.every(cap => 
        server.capabilities.includes(cap)
      )) {
        return false;
      }

      // Check response time
      if (criteria.maxResponseTime && server.responseTime > criteria.maxResponseTime) {
        return false;
      }

      // Check success rate
      if (criteria.minSuccessRate && server.successRate < criteria.minSuccessRate) {
        return false;
      }

      // Check excluded servers
      if (criteria.excludeServers?.includes(server.id)) {
        return false;
      }

      // Check current load
      if (server.currentLoad >= server.maxLoad) {
        return false;
      }

      return true;
    });
  }

  /**
   * Round-robin server selection
   */
  private roundRobinSelection(servers: MCPServerInstance[]): MCPServerInstance {
    const server = servers[this.roundRobinIndex % servers.length];
    this.roundRobinIndex++;
    return server;
  }

  /**
   * Least connections server selection
   */
  private leastConnectionsSelection(servers: MCPServerInstance[]): MCPServerInstance {
    return servers.reduce((min, server) => 
      server.currentLoad < min.currentLoad ? server : min
    );
  }

  /**
   * Weighted response time server selection
   */
  private weightedResponseTimeSelection(servers: MCPServerInstance[]): MCPServerInstance {
    const weights = servers.map(server => {
      const responseTimeWeight = 1 / (server.responseTime + 1);
      const successRateWeight = server.successRate;
      const loadWeight = 1 - (server.currentLoad / server.maxLoad);
      return responseTimeWeight * successRateWeight * loadWeight;
    });

    const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
    const random = Math.random() * totalWeight;
    
    let cumulativeWeight = 0;
    for (let i = 0; i < servers.length; i++) {
      cumulativeWeight += weights[i];
      if (random <= cumulativeWeight) {
        return servers[i];
      }
    }

    return servers[0]; // Fallback
  }

  /**
   * Capability-based server selection
   */
  private capabilityBasedSelection(
    servers: MCPServerInstance[],
    request: MCPRequest
  ): MCPServerInstance {
    // Score servers based on capability match and specialization
    const scoredServers = servers.map(server => {
      const capabilityScore = this.calculateCapabilityScore(server, request);
      const performanceScore = server.successRate * (1 - server.currentLoad / server.maxLoad);
      const totalScore = capabilityScore * 0.6 + performanceScore * 0.4;
      
      return { server, score: totalScore };
    });

    // Sort by score and return the best
    scoredServers.sort((a, b) => b.score - a.score);
    return scoredServers[0].server;
  }

  /**
   * Adaptive ML-based server selection
   */
  private async adaptiveMLSelection(
    servers: MCPServerInstance[],
    request: MCPRequest
  ): Promise<MCPServerInstance> {
    // For now, use a sophisticated heuristic approach
    // In production, this would use a trained ML model
    
    const features = servers.map(server => ({
      server,
      features: {
        responseTime: server.responseTime,
        successRate: server.successRate,
        currentLoad: server.currentLoad / server.maxLoad,
        capabilityMatch: this.calculateCapabilityScore(server, request),
        healthScore: this.calculateHealthScore(server),
        priority: this.getPriorityScore(request.priority)
      }
    }));

    // Calculate composite score using weighted features
    const weights = {
      responseTime: -0.25,  // Lower is better
      successRate: 0.30,    // Higher is better
      currentLoad: -0.20,   // Lower is better
      capabilityMatch: 0.25, // Higher is better
      healthScore: 0.15,    // Higher is better
      priority: 0.05        // Higher priority gets slight boost
    };

    let bestServer = features[0].server;
    let bestScore = -Infinity;

    for (const { server, features: f } of features) {
      const score = 
        f.responseTime * weights.responseTime +
        f.successRate * weights.successRate +
        f.currentLoad * weights.currentLoad +
        f.capabilityMatch * weights.capabilityMatch +
        f.healthScore * weights.healthScore +
        f.priority * weights.priority;

      if (score > bestScore) {
        bestScore = score;
        bestServer = server;
      }
    }

    return bestServer;
  }

  /**
   * Calculate capability match score
   */
  private calculateCapabilityScore(
    server: MCPServerInstance,
    request: MCPRequest
  ): number {
    const requiredCaps = request.requiredCapabilities;
    const serverCaps = server.capabilities;
    
    // Base score for having all required capabilities
    const hasAllRequired = requiredCaps.every(cap => serverCaps.includes(cap));
    if (!hasAllRequired) return 0;
    
    // Bonus for specialization (fewer extra capabilities)
    const extraCaps = serverCaps.filter(cap => !requiredCaps.includes(cap));
    const specializationScore = 1 / (1 + extraCaps.length * 0.1);
    
    return specializationScore;
  }

  /**
   * Calculate server health score
   */
  private calculateHealthScore(server: MCPServerInstance): number {
    const statusScores = {
      'healthy': 1.0,
      'degraded': 0.7,
      'unhealthy': 0.3,
      'offline': 0.0
    };
    
    const statusScore = statusScores[server.status] || 0;
    const freshnessScore = Math.max(0, 1 - 
      (Date.now() - server.lastHealthCheck.getTime()) / (5 * 60 * 1000) // 5 minutes
    );
    
    return statusScore * freshnessScore;
  }

  /**
   * Get priority score
   */
  private getPriorityScore(priority: string): number {
    const scores = {
      'low': 0.1,
      'medium': 0.3,
      'high': 0.7,
      'critical': 1.0
    };
    return scores[priority as keyof typeof scores] || 0.3;
  }
}

/**
 * Failover Manager
 */
export class FailoverManager extends EventEmitter {
  private logger: Logger;
  private circuitBreakers: Map<string, CircuitBreaker> = new Map();
  private retryAttempts: Map<string, number> = new Map();

  constructor(logger: Logger) {
    super();
    this.logger = logger;
  }

  /**
   * Execute request with failover support
   */
  async executeWithFailover(
    primaryServer: MCPServerInstance,
    backupServers: MCPServerInstance[],
    request: MCPRequest
  ): Promise<MCPResponse> {
    const allServers = [primaryServer, ...backupServers];
    let lastError: Error | null = null;

    for (let i = 0; i < allServers.length; i++) {
      const server = allServers[i];
      const circuitBreaker = this.getCircuitBreaker(server.id);

      if (circuitBreaker.isOpen()) {
        this.logger.warn(`Circuit breaker open for server ${server.id}, skipping`);
        continue;
      }

      try {
        const response = await this.executeRequest(server, request);
        circuitBreaker.recordSuccess();
        this.retryAttempts.delete(request.id);
        
        if (i > 0) {
          this.emit('failover-success', { 
            requestId: request.id, 
            failedServers: allServers.slice(0, i),
            successServer: server 
          });
        }
        
        return response;
      } catch (error) {
        lastError = error as Error;
        circuitBreaker.recordFailure();
        
        this.logger.warn(`Request failed on server ${server.id}`, {
          requestId: request.id,
          serverId: server.id,
          error: error instanceof Error ? error.message : String(error),
          attempt: i + 1
        });

        // Check if we should retry based on error type
        if (!this.shouldRetry(error as Error, request.retryPolicy)) {
          break;
        }

        // Apply backoff delay before trying next server
        if (i < allServers.length - 1) {
          await this.applyBackoff(request, i);
        }
      }
    }

    // All servers failed
    this.emit('failover-exhausted', {
      requestId: request.id,
      failedServers: allServers,
      lastError
    });

    throw new Error(`All servers failed for request ${request.id}: ${lastError?.message}`);
  }

  /**
   * Execute request on specific server
   */
  private async executeRequest(
    server: MCPServerInstance,
    request: MCPRequest
  ): Promise<MCPResponse> {
    const startTime = Date.now();
    
    // Simulate MCP request execution
    // In production, this would make actual MCP calls
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const responseTime = Date.now() - startTime;
        
        // Simulate occasional failures for testing
        if (Math.random() < 0.1) {
          reject(new Error('Simulated server error'));
          return;
        }
        
        resolve({
          id: request.id,
          success: true,
          data: { result: 'success', serverId: server.id },
          serverId: server.id,
          responseTime,
          metadata: { timestamp: new Date().toISOString() }
        });
      }, server.responseTime);
    });
  }

  /**
   * Get or create circuit breaker for server
   */
  private getCircuitBreaker(serverId: string): CircuitBreaker {
    if (!this.circuitBreakers.has(serverId)) {
      this.circuitBreakers.set(serverId, new CircuitBreaker({
        failureThreshold: 5,
        recoveryTimeout: 30000,
        monitoringPeriod: 60000
      }));
    }
    return this.circuitBreakers.get(serverId)!;
  }

  /**
   * Check if request should be retried
   */
  private shouldRetry(error: Error, retryPolicy: RetryPolicy): boolean {
    const currentAttempts = this.retryAttempts.get(error.message) || 0;
    
    if (currentAttempts >= retryPolicy.maxRetries) {
      return false;
    }

    // Check if error is retryable
    if (retryPolicy.retryableErrors.length > 0) {
      return retryPolicy.retryableErrors.some(retryableError => 
        error.message.includes(retryableError)
      );
    }

    return true;
  }

  /**
   * Apply backoff delay
   */
  private async applyBackoff(request: MCPRequest, attempt: number): Promise<void> {
    const { backoffStrategy, baseDelay, maxDelay } = request.retryPolicy;
    let delay = baseDelay;

    switch (backoffStrategy) {
      case 'linear':
        delay = baseDelay * (attempt + 1);
        break;
      case 'exponential':
        delay = baseDelay * Math.pow(2, attempt);
        break;
      case 'fixed':
        delay = baseDelay;
        break;
    }

    delay = Math.min(delay, maxDelay);
    
    this.logger.debug(`Applying backoff delay: ${delay}ms`, {
      requestId: request.id,
      attempt,
      strategy: backoffStrategy
    });

    await new Promise(resolve => setTimeout(resolve, delay));
  }
}

/**
 * Circuit Breaker Implementation
 */
class CircuitBreaker {
  private state: 'closed' | 'open' | 'half-open' = 'closed';
  private failureCount = 0;
  private lastFailureTime = 0;
  private config: {
    failureThreshold: number;
    recoveryTimeout: number;
    monitoringPeriod: number;
  };

  constructor(config: {
    failureThreshold: number;
    recoveryTimeout: number;
    monitoringPeriod: number;
  }) {
    this.config = config;
  }

  isOpen(): boolean {
    if (this.state === 'open') {
      // Check if recovery timeout has passed
      if (Date.now() - this.lastFailureTime > this.config.recoveryTimeout) {
        this.state = 'half-open';
        return false;
      }
      return true;
    }
    return false;
  }

  recordSuccess(): void {
    this.failureCount = 0;
    this.state = 'closed';
  }

  recordFailure(): void {
    this.failureCount++;
    this.lastFailureTime = Date.now();
    
    if (this.failureCount >= this.config.failureThreshold) {
      this.state = 'open';
    }
  }

  getState(): string {
    return this.state;
  }
}

/**
 * Main MCP Orchestrator
 */
export class MCPOrchestrator extends EventEmitter {
  private serverRegistry: Map<string, MCPServerInstance> = new Map();
  private loadBalancer: IntelligentLoadBalancer;
  private failoverManager: FailoverManager;
  private healthMonitor: ServerHealthMonitor;
  private logger: Logger;
  private metrics: PerformanceMetrics;
  private isRunning = false;

  constructor(
    logger: Logger,
    metrics: PerformanceMetrics,
    loadBalancingStrategy: LoadBalancingStrategy = 'adaptive-ml'
  ) {
    super();
    this.logger = logger;
    this.metrics = metrics;
    this.loadBalancer = new IntelligentLoadBalancer(loadBalancingStrategy, logger, metrics);
    this.failoverManager = new FailoverManager(logger);
    this.healthMonitor = new ServerHealthMonitor(logger, this.serverRegistry);
    
    this.setupEventHandlers();
  }

  /**
   * Start the orchestrator
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      this.logger.warn('Orchestrator is already running');
      return;
    }

    this.logger.info('Starting MCP Orchestrator');
    
    // Start health monitoring
    await this.healthMonitor.start();
    
    this.isRunning = true;
    this.emit('started');
    
    this.logger.info('MCP Orchestrator started successfully');
  }

  /**
   * Stop the orchestrator
   */
  async stop(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    this.logger.info('Stopping MCP Orchestrator');
    
    // Stop health monitoring
    await this.healthMonitor.stop();
    
    this.isRunning = false;
    this.emit('stopped');
    
    this.logger.info('MCP Orchestrator stopped');
  }

  /**
   * Register a new MCP server
   */
  async registerServer(server: Omit<MCPServerInstance, 'lastHealthCheck'>): Promise<void> {
    const serverInstance: MCPServerInstance = {
      ...server,
      lastHealthCheck: new Date()
    };

    this.serverRegistry.set(server.id, serverInstance);
    
    this.logger.info(`Registered MCP server: ${server.name}`, {
      serverId: server.id,
      capabilities: server.capabilities
    });
    
    this.emit('server-registered', serverInstance);
    
    // Perform initial health check
    await this.healthMonitor.checkServerHealth(server.id);
  }

  /**
   * Unregister an MCP server
   */
  async unregisterServer(serverId: string): Promise<void> {
    const server = this.serverRegistry.get(serverId);
    if (!server) {
      this.logger.warn(`Attempted to unregister unknown server: ${serverId}`);
      return;
    }

    this.serverRegistry.delete(serverId);
    
    this.logger.info(`Unregistered MCP server: ${server.name}`, { serverId });
    this.emit('server-unregistered', server);
  }

  /**
   * Execute an MCP request with intelligent orchestration
   */
  async orchestrateRequest(request: MCPRequest): Promise<MCPResponse> {
    if (!this.isRunning) {
      throw new Error('Orchestrator is not running');
    }

    const startTime = Date.now();
    this.logger.debug(`Orchestrating request: ${request.id}`, {
      method: request.method,
      capabilities: request.requiredCapabilities,
      priority: request.priority
    });

    try {
      // Get all healthy servers
      const availableServers = Array.from(this.serverRegistry.values())
        .filter(server => server.status !== 'offline');

      if (availableServers.length === 0) {
        throw new Error('No available servers');
      }

      // Select optimal server
      const primaryServer = await this.loadBalancer.selectServer(availableServers, request);
      if (!primaryServer) {
        throw new Error('No suitable server found for request');
      }

      // Get backup servers
      const backupServers = availableServers
        .filter(server => server.id !== primaryServer.id)
        .slice(0, 2); // Limit to 2 backup servers

      // Execute with failover
      const response = await this.failoverManager.executeWithFailover(
        primaryServer,
        backupServers,
        request
      );

      // Record metrics
      const responseTime = Date.now() - startTime;
      this.metrics.recordRequestMetrics({
        requestId: request.id,
        serverId: response.serverId,
        responseTime,
        success: response.success,
        method: request.method,
        timestamp: new Date()
      });

      this.logger.debug(`Request completed successfully: ${request.id}`, {
        serverId: response.serverId,
        responseTime
      });

      return response;
    } catch (error) {
      const responseTime = Date.now() - startTime;
      
      this.logger.error(`Request failed: ${request.id}`, {
        error: error instanceof Error ? error.message : String(error),
        responseTime
      });

      this.metrics.recordRequestMetrics({
        requestId: request.id,
        serverId: 'unknown',
        responseTime,
        success: false,
        method: request.method,
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date()
      });

      throw error;
    }
  }

  /**
   * Get server registry status
   */
  getServerStatus(): MCPServerInstance[] {
    return Array.from(this.serverRegistry.values());
  }

  /**
   * Get orchestrator metrics
   */
  getMetrics(): any {
    return this.metrics.getMetrics();
  }

  /**
   * Setup event handlers
   */
  private setupEventHandlers(): void {
    this.failoverManager.on('failover-success', (event: any) => {
      this.logger.info('Failover successful', event);
      this.emit('failover-success', event);
    });

    this.failoverManager.on('failover-exhausted', (event: any) => {
      this.logger.error('All failover attempts exhausted', event);
      this.emit('failover-exhausted', event);
    });

    this.healthMonitor.on('server-health-changed', (event: any) => {
      this.logger.info('Server health changed', event);
      this.emit('server-health-changed', event);
    });
  }
}

/**
 * Server Health Monitor
 */
export class ServerHealthMonitor extends EventEmitter {
  private logger: Logger;
  private serverRegistry: Map<string, MCPServerInstance>;
  private healthCheckInterval: NodeJS.Timeout | null = null;
  private isRunning = false;

  constructor(
    logger: Logger,
    serverRegistry: Map<string, MCPServerInstance>
  ) {
    super();
    this.logger = logger;
    this.serverRegistry = serverRegistry;
  }

  /**
   * Start health monitoring
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      return;
    }

    this.logger.info('Starting server health monitoring');
    
    // Perform initial health checks
    await this.performHealthChecks();
    
    // Schedule periodic health checks
    this.healthCheckInterval = setInterval(
      () => this.performHealthChecks(),
      30000 // 30 seconds
    );
    
    this.isRunning = true;
  }

  /**
   * Stop health monitoring
   */
  async stop(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    this.logger.info('Stopping server health monitoring');
    
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
    }
    
    this.isRunning = false;
  }

  /**
   * Check health of specific server
   */
  async checkServerHealth(serverId: string): Promise<void> {
    const server = this.serverRegistry.get(serverId);
    if (!server) {
      this.logger.warn(`Health check requested for unknown server: ${serverId}`);
      return;
    }

    const startTime = Date.now();
    let newStatus: MCPServerInstance['status'] = 'healthy';
    let responseTime = 0;

    try {
      // Simulate health check
      // In production, this would make actual health check requests
      await new Promise((resolve, reject) => {
        setTimeout(() => {
          responseTime = Date.now() - startTime;
          
          // Simulate occasional health issues
          if (Math.random() < 0.05) {
            reject(new Error('Health check failed'));
            return;
          }
          
          resolve(true);
        }, Math.random() * 100 + 50); // 50-150ms response time
      });

      // Determine status based on response time
      if (responseTime > 1000) {
        newStatus = 'degraded';
      } else if (responseTime > 2000) {
        newStatus = 'unhealthy';
      }
    } catch (error) {
      newStatus = 'unhealthy';
      responseTime = Date.now() - startTime;
      
      this.logger.warn(`Health check failed for server ${serverId}`, {
        error: error instanceof Error ? error.message : String(error),
        responseTime
      });
    }

    // Update server status
    const oldStatus = server.status;
    server.status = newStatus;
    server.responseTime = responseTime;
    server.lastHealthCheck = new Date();

    // Emit event if status changed
    if (oldStatus !== newStatus) {
      this.emit('server-health-changed', {
        serverId,
        oldStatus,
        newStatus,
        responseTime
      });
    }
  }

  /**
   * Perform health checks on all servers
   */
  private async performHealthChecks(): Promise<void> {
    const serverIds = Array.from(this.serverRegistry.keys());
    
    // Check all servers in parallel
    await Promise.allSettled(
      serverIds.map(serverId => this.checkServerHealth(serverId))
    );
  }
}

/**
 * Default retry policy
 */
export const DEFAULT_RETRY_POLICY: RetryPolicy = {
  maxRetries: 3,
  backoffStrategy: 'exponential',
  baseDelay: 1000,
  maxDelay: 10000,
  retryableErrors: ['timeout', 'connection', 'server error']
};

/**
 * Create default MCP request
 */
export function createMCPRequest(
  method: string,
  params: any,
  requiredCapabilities: string[] = [],
  options: Partial<MCPRequest> = {}
): MCPRequest {
  return {
    id: `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    method,
    params,
    requiredCapabilities,
    priority: 'medium',
    timeout: 30000,
    retryPolicy: DEFAULT_RETRY_POLICY,
    metadata: {},
    ...options
  };
}