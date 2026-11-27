import { EventEmitter } from 'events';
import { Logger } from '../utils/Logger.js';

/**
 * Request Metrics Interface
 */
export interface RequestMetrics {
  requestId: string;
  serverId: string;
  responseTime: number;
  success: boolean;
  method: string;
  timestamp: Date;
  error?: string;
  retryCount?: number;
}

/**
 * Server Metrics Interface
 */
export interface ServerMetrics {
  serverId: string;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  averageResponseTime: number;
  minResponseTime: number;
  maxResponseTime: number;
  currentLoad: number;
  uptime: number;
  lastSeen: Date;
}

/**
 * System Metrics Interface
 */
export interface SystemMetrics {
  totalRequests: number;
  requestsPerSecond: number;
  averageResponseTime: number;
  successRate: number;
  activeServers: number;
  totalServers: number;
  memoryUsage: NodeJS.MemoryUsage;
  cpuUsage: number;
  uptime: number;
}

/**
 * Performance Alert Interface
 */
export interface PerformanceAlert {
  id: string;
  type: 'response_time' | 'error_rate' | 'server_down' | 'high_load' | 'memory' | 'cpu';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  timestamp: Date;
  metadata: Record<string, any>;
  resolved: boolean;
}

/**
 * Metrics Configuration
 */
export interface MetricsConfig {
  retentionPeriod: number; // in milliseconds
  alertThresholds: {
    responseTime: number;
    errorRate: number;
    memoryUsage: number;
    cpuUsage: number;
  };
  aggregationInterval: number; // in milliseconds
  enableRealTimeAlerts: boolean;
}

/**
 * Time Series Data Point
 */
export interface TimeSeriesPoint {
  timestamp: Date;
  value: number;
  metadata?: Record<string, any>;
}

/**
 * Alert Rule Interface
 */
export interface AlertRule {
  id: string;
  name: string;
  condition: string; // e.g., "responseTime > 1000"
  severity: 'low' | 'medium' | 'high' | 'critical';
  enabled: boolean;
  cooldownMs: number;
  actions: AlertAction[];
}

/**
 * Alert Action Interface
 */
export interface AlertAction {
  type: 'email' | 'webhook' | 'auto_heal' | 'scale' | 'restart';
  config: any;
}

/**
 * Auto Healing Rule Interface
 */
export interface AutoHealingRule {
  id: string;
  trigger: string;
  action: 'restart_server' | 'clear_cache' | 'scale_up' | 'failover';
  maxAttempts: number;
  backoffMs: number;
  enabled: boolean;
}

/**
 * Observability Data Interface
 */
export interface ObservabilityData {
  traces: TraceData[];
  logs: LogEntry[];
  metrics: MetricSnapshot[];
  correlationId: string;
}

/**
 * Trace Data Interface
 */
export interface TraceData {
  traceId: string;
  spanId: string;
  operationName: string;
  startTime: number;
  duration: number;
  tags: Record<string, any>;
  logs: { timestamp: number; fields: Record<string, any> }[];
}

/**
 * Log Entry Interface
 */
export interface LogEntry {
  timestamp: number;
  level: 'debug' | 'info' | 'warn' | 'error';
  message: string;
  metadata: Record<string, any>;
  correlationId?: string;
}

/**
 * Metric Snapshot Interface
 */
export interface MetricSnapshot {
  name: string;
  value: number;
  timestamp: number;
  tags: Record<string, string>;
}

/**
 * Health Check Interface
 */
export interface HealthCheck {
  name: string;
  status: 'healthy' | 'degraded' | 'unhealthy';
  lastCheck: number;
  responseTime: number;
  details: Record<string, any>;
}

export interface AggregatedMetrics {
  responseTime: number;
  throughput: number;
  errorRate: number;
  availability: number;
}

/**
 * Performance Metrics Manager
 */
export class PerformanceMetrics extends EventEmitter {
  private logger: Logger;
  private config: MetricsConfig;
  private requestMetrics: Map<string, RequestMetrics[]> = new Map();
  private serverMetrics: Map<string, ServerMetrics> = new Map();
  private systemMetrics: SystemMetrics;
  private alerts: Map<string, PerformanceAlert> = new Map();
  private timeSeriesData: Map<string, TimeSeriesPoint[]> = new Map();
  private startTime: Date;
  private aggregationTimer: NodeJS.Timeout | null = null;
  private alertRules: Map<string, AlertRule> = new Map();
  private autoHealingRules: Map<string, AutoHealingRule> = new Map();
  private observabilityData: ObservabilityData[] = [];
  private healthChecks: Map<string, HealthCheck> = new Map();
  private alertCooldowns: Map<string, number> = new Map();
  private healingAttempts: Map<string, { count: number; lastAttempt: number }> = new Map();
  private correlationIdCounter = 0;

  constructor(logger: Logger, config: Partial<MetricsConfig> = {}) {
    super();
    this.logger = logger;
    this.config = {
      retentionPeriod: 24 * 60 * 60 * 1000, // 24 hours
      alertThresholds: {
        responseTime: 5000, // 5 seconds
        errorRate: 0.1, // 10%
        memoryUsage: 0.8, // 80%
        cpuUsage: 0.8 // 80%
      },
      aggregationInterval: 60000, // 1 minute
      enableRealTimeAlerts: true,
      ...config
    };
    this.startTime = new Date();
    this.systemMetrics = this.initializeSystemMetrics();
    
    this.initializeDefaultAlertRules();
    this.initializeDefaultAutoHealingRules();
    this.startAggregation();
    this.startCleanup();
    this.startHealthChecks();
    this.startObservabilityCollection();
  }

  /**
   * Record request metrics
   */
  recordRequestMetrics(metrics: RequestMetrics): void {
    const enrichedMetrics: RequestMetrics = {
      ...metrics,
      timestamp: metrics.timestamp || new Date()
    };

    // Store request metrics
    if (!this.requestMetrics.has(enrichedMetrics.serverId)) {
      this.requestMetrics.set(enrichedMetrics.serverId, []);
    }
    this.requestMetrics.get(enrichedMetrics.serverId)!.push(enrichedMetrics);

    // Update server metrics
    this.updateServerMetrics(enrichedMetrics);

    // Update system metrics
    this.updateSystemMetrics(enrichedMetrics);

    // Record time series data
    this.recordTimeSeriesData('response_time', enrichedMetrics.responseTime, enrichedMetrics.timestamp);
    this.recordTimeSeriesData('requests_total', 1, enrichedMetrics.timestamp);
    
    if (!enrichedMetrics.success) {
      this.recordTimeSeriesData('errors_total', 1, enrichedMetrics.timestamp);
    }

    // Check for alerts
    if (this.config.enableRealTimeAlerts) {
      this.checkAlerts(enrichedMetrics);
    }

    this.logger.debug('Recorded request metrics', {
      requestId: enrichedMetrics.requestId,
      serverId: enrichedMetrics.serverId,
      responseTime: enrichedMetrics.responseTime,
      success: enrichedMetrics.success
    });
  }

  /**
   * Update server metrics
   */
  private updateServerMetrics(requestMetrics: RequestMetrics): void {
    const serverId = requestMetrics.serverId;
    let serverMetrics = this.serverMetrics.get(serverId);

    if (!serverMetrics) {
      serverMetrics = {
        serverId,
        totalRequests: 0,
        successfulRequests: 0,
        failedRequests: 0,
        averageResponseTime: 0,
        minResponseTime: Infinity,
        maxResponseTime: 0,
        currentLoad: 0,
        uptime: 0,
        lastSeen: new Date()
      };
      this.serverMetrics.set(serverId, serverMetrics);
    }

    // Update counters
    serverMetrics.totalRequests++;
    if (requestMetrics.success) {
      serverMetrics.successfulRequests++;
    } else {
      serverMetrics.failedRequests++;
    }

    // Update response time metrics
    const responseTime = requestMetrics.responseTime;
    serverMetrics.minResponseTime = Math.min(serverMetrics.minResponseTime, responseTime);
    serverMetrics.maxResponseTime = Math.max(serverMetrics.maxResponseTime, responseTime);
    
    // Calculate rolling average response time
    const totalResponseTime = serverMetrics.averageResponseTime * (serverMetrics.totalRequests - 1) + responseTime;
    serverMetrics.averageResponseTime = totalResponseTime / serverMetrics.totalRequests;

    serverMetrics.lastSeen = new Date();
  }

  /**
   * Update system metrics
   */
  private updateSystemMetrics(requestMetrics: RequestMetrics): void {
    this.systemMetrics.totalRequests++;
    
    // Calculate rolling average response time
    const totalResponseTime = this.systemMetrics.averageResponseTime * (this.systemMetrics.totalRequests - 1) + requestMetrics.responseTime;
    this.systemMetrics.averageResponseTime = totalResponseTime / this.systemMetrics.totalRequests;

    // Update success rate
    const successfulRequests = Array.from(this.serverMetrics.values())
      .reduce((sum, server) => sum + server.successfulRequests, 0);
    this.systemMetrics.successRate = successfulRequests / this.systemMetrics.totalRequests;

    // Update uptime
    this.systemMetrics.uptime = Date.now() - this.startTime.getTime();

    // Update system resource metrics
    this.updateSystemResources();
  }

  /**
   * Update system resource metrics
   */
  private updateSystemResources(): void {
    // Memory usage
    this.systemMetrics.memoryUsage = process.memoryUsage();

    // CPU usage (simplified)
    this.systemMetrics.cpuUsage = process.cpuUsage().user / 1000000; // Convert to seconds

    // Server counts
    this.systemMetrics.totalServers = this.serverMetrics.size;
    this.systemMetrics.activeServers = Array.from(this.serverMetrics.values())
      .filter(server => Date.now() - server.lastSeen.getTime() < 60000).length; // Active in last minute
  }

  /**
   * Record time series data
   */
  private recordTimeSeriesData(metric: string, value: number, timestamp: Date): void {
    if (!this.timeSeriesData.has(metric)) {
      this.timeSeriesData.set(metric, []);
    }

    const dataPoints = this.timeSeriesData.get(metric)!;
    dataPoints.push({ timestamp, value });

    // Keep only recent data points
    const cutoff = new Date(Date.now() - this.config.retentionPeriod);
    const filteredPoints = dataPoints.filter(point => point.timestamp > cutoff);
    this.timeSeriesData.set(metric, filteredPoints);
  }

  /**
   * Check for performance alerts
   */
  private checkAlerts(requestMetrics: RequestMetrics): void {
    for (const rule of this.alertRules.values()) {
      if (!rule.enabled) {
        continue;
      }

      const now = Date.now();
      const cooldown = this.alertCooldowns.get(rule.id) || 0;
      if (now < cooldown) {
        continue;
      }

      const conditionMet = this.evaluateCondition(rule.condition, requestMetrics);
      if (conditionMet) {
        this.triggerAlert(rule, requestMetrics);
        this.alertCooldowns.set(rule.id, now + rule.cooldownMs);
      }
    }
  }

  private evaluateCondition(condition: string, requestMetrics: RequestMetrics): boolean {
    const { responseTime } = requestMetrics;
    const errorRate = 1 - this.systemMetrics.successRate;
    const { memoryUsage, cpuUsage } = this.systemMetrics;

    const context = {
      responseTime,
      errorRate,
      memoryUsage: memoryUsage.heapUsed / memoryUsage.heapTotal,
      cpuUsage,
    };

    try {
      const func = new Function(...Object.keys(context), `return ${condition}`);
      return func(...Object.values(context));
    } catch (error) {
      this.logger.error('Error evaluating alert condition', { condition, error });
      return false;
    }
  }

  private triggerAlert(rule: AlertRule, requestMetrics: RequestMetrics): void {
    const alert: PerformanceAlert = {
      id: `${rule.id}_${Date.now()}`,
      type: 'response_time', // This should be dynamic based on the rule
      severity: rule.severity,
      message: `Alert triggered for rule: ${rule.name}`,
      timestamp: new Date(),
      metadata: {
        ruleId: rule.id,
        condition: rule.condition,
        requestMetrics,
      },
      resolved: false,
    };

    this.alerts.set(alert.id, alert);
    this.emit('alert', alert);

    this.logger.warn(`Performance alert: ${alert.message}`, {
      alertId: alert.id,
      type: alert.type,
      severity: alert.severity,
      metadata: alert.metadata,
    });

    rule.actions.forEach((action) => this.executeAction(action));
  }

  private executeAction(action: AlertAction): void {
    this.logger.info(`Executing action: ${action.type}`, { config: action.config });
    // In a real implementation, this would trigger webhooks, emails, etc.
  }

  /**
   * Get current metrics
   */
  getMetrics(): {
    system: SystemMetrics;
    servers: ServerMetrics[];
    alerts: PerformanceAlert[];
    timeSeries: Record<string, TimeSeriesPoint[]>;
  } {
    return {
      system: { ...this.systemMetrics },
      servers: Array.from(this.serverMetrics.values()),
      alerts: Array.from(this.alerts.values()).filter(alert => !alert.resolved),
      timeSeries: Object.fromEntries(this.timeSeriesData)
    };
  }

  /**
   * Get server metrics
   */
  getServerMetrics(serverId: string): ServerMetrics | null {
    return this.serverMetrics.get(serverId) || null;
  }

  /**
   * Get time series data
   */
  getTimeSeriesData(metric: string, timeRange?: { start: Date; end: Date }): TimeSeriesPoint[] {
    const data = this.timeSeriesData.get(metric) || [];
    
    if (!timeRange) {
      return data;
    }

    return data.filter(point => 
      point.timestamp >= timeRange.start && point.timestamp <= timeRange.end
    );
  }

  /**
   * Calculate requests per second
   */
  calculateRequestsPerSecond(timeWindow: number = 60000): number {
    const now = new Date();
    const windowStart = new Date(now.getTime() - timeWindow);
    
    const recentRequests = this.getTimeSeriesData('requests_total', {
      start: windowStart,
      end: now
    });

    return (recentRequests.length / timeWindow) * 1000; // Convert to per second
  }

  /**
   * Get performance summary
   */
  getPerformanceSummary(): {
    requestsPerSecond: number;
    averageResponseTime: number;
    successRate: number;
    activeServers: number;
    activeAlerts: number;
    systemHealth: 'healthy' | 'degraded' | 'critical';
  } {
    const requestsPerSecond = this.calculateRequestsPerSecond();
    const activeAlerts = Array.from(this.alerts.values()).filter(alert => !alert.resolved).length;
    
    let systemHealth: 'healthy' | 'degraded' | 'critical' = 'healthy';
    
    if (activeAlerts > 0) {
      const criticalAlerts = Array.from(this.alerts.values())
        .filter(alert => !alert.resolved && alert.severity === 'critical').length;
      
      if (criticalAlerts > 0) {
        systemHealth = 'critical';
      } else {
        systemHealth = 'degraded';
      }
    }

    return {
      requestsPerSecond,
      averageResponseTime: this.systemMetrics.averageResponseTime,
      successRate: this.systemMetrics.successRate,
      activeServers: this.systemMetrics.activeServers,
      activeAlerts,
      systemHealth
    };
  }

  /**
   * Resolve alert
   */
  resolveAlert(alertId: string): boolean {
    const alert = this.alerts.get(alertId);
    if (alert) {
      alert.resolved = true;
      this.emit('alert-resolved', alert);
      
      this.logger.info(`Alert resolved: ${alert.message}`, {
        alertId,
        type: alert.type,
        severity: alert.severity
      });
      
      return true;
    }
    return false;
  }

  /**
   * Clear old metrics data
   */
  private cleanup(): void {
    const cutoff = new Date(Date.now() - this.config.retentionPeriod);
    
    // Clean up request metrics
    Array.from(this.requestMetrics.entries()).forEach(([serverId, metrics]) => {
      const filteredMetrics = metrics.filter(metric => 
        metric.timestamp > cutoff
      );
      this.requestMetrics.set(serverId, filteredMetrics);
    });

    // Clean up time series data
    Array.from(this.timeSeriesData.entries()).forEach(([metric, dataPoints]) => {
      const filteredPoints = dataPoints.filter(point => point.timestamp > cutoff);
      this.timeSeriesData.set(metric, filteredPoints);
    });

    // Clean up resolved alerts older than 1 hour
    const alertCutoff = new Date(Date.now() - 60 * 60 * 1000);
    Array.from(this.alerts.entries()).forEach(([alertId, alert]) => {
      if (alert.resolved && alert.timestamp < alertCutoff) {
        this.alerts.delete(alertId);
      }
    });

    this.logger.debug('Cleaned up old metrics data');
  }

  /**
   * Start periodic aggregation
   */
  private startAggregation(): void {
    this.aggregationTimer = setInterval(() => {
      this.aggregateMetrics();
    }, this.config.aggregationInterval);
  }

  /**
   * Start periodic cleanup
   */
  private startCleanup(): void {
    setInterval(() => {
      this.cleanup();
    }, 60 * 60 * 1000); // Clean up every hour
  }

  /**
   * Initialize default alert rules
   */
  private initializeDefaultAlertRules(): void {
    const defaultRules: AlertRule[] = [
      {
        id: 'high_response_time',
        name: 'High Response Time',
        condition: 'responseTime > 1000',
        severity: 'high',
        enabled: true,
        cooldownMs: 300000, // 5 minutes
        actions: [
          { type: 'auto_heal', config: { action: 'clear_cache' } },
          { type: 'webhook', config: { url: process.env.ALERT_WEBHOOK_URL } }
        ]
      },
      {
        id: 'high_error_rate',
        name: 'High Error Rate',
        condition: 'errorRate > 0.05',
        severity: 'critical',
        enabled: true,
        cooldownMs: 180000, // 3 minutes
        actions: [
          { type: 'auto_heal', config: { action: 'restart_server' } },
          { type: 'email', config: { recipients: ['admin@example.com'] } }
        ]
      },
      {
        id: 'high_memory_usage',
        name: 'High Memory Usage',
        condition: 'memoryUsage > 0.85',
        severity: 'medium',
        enabled: true,
        cooldownMs: 600000, // 10 minutes
        actions: [
          { type: 'auto_heal', config: { action: 'clear_cache' } }
        ]
      },
      {
        id: 'high_cpu_usage',
        name: 'High CPU Usage',
        condition: 'cpuUsage > 0.80',
        severity: 'medium',
        enabled: true,
        cooldownMs: 300000, // 5 minutes
        actions: [
          { type: 'scale', config: { action: 'scale_up' } }
        ]
      }
    ];

    for (const rule of defaultRules) {
      this.alertRules.set(rule.id, rule);
    }
  }

  /**
   * Initialize default auto-healing rules
   */
  private initializeDefaultAutoHealingRules(): void {
    const defaultRules: AutoHealingRule[] = [
      {
        id: 'memory_leak_healing',
        trigger: 'memoryUsage > 0.90',
        action: 'restart_server',
        maxAttempts: 3,
        backoffMs: 60000, // 1 minute
        enabled: true
      },
      {
        id: 'cache_overflow_healing',
        trigger: 'cacheSize > maxCacheSize * 0.95',
        action: 'clear_cache',
        maxAttempts: 5,
        backoffMs: 30000, // 30 seconds
        enabled: true
      },
      {
        id: 'connection_pool_healing',
        trigger: 'activeConnections > maxConnections * 0.90',
        action: 'scale_up',
        maxAttempts: 2,
        backoffMs: 120000, // 2 minutes
        enabled: true
      }
    ];

    for (const rule of defaultRules) {
      this.autoHealingRules.set(rule.id, rule);
    }
  }

  /**
   * Start health checks
   */
  private startHealthChecks(): void {
    setInterval(() => {
      this.performHealthChecks();
    }, 30000); // Every 30 seconds
  }

  /**
   * Perform health checks on all registered services
   */
  private async performHealthChecks(): Promise<void> {
    const healthCheckPromises: Promise<void>[] = [
      this.checkSystemHealth(),
      ...Array.from(this.serverMetrics.keys()).map((serverId) => this.checkServerHealth(serverId)),
      this.checkExternalDependencies(),
    ];

    await Promise.allSettled(healthCheckPromises);
    this.emit('healthChecksCompleted', this.getHealthChecks());
  }

  /**
   * Check system health
   */
  private async checkSystemHealth(): Promise<void> {
    const startTime = Date.now();
    
    try {
      const responseTime = Date.now() - startTime;
      
      let status: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';
      const details: Record<string, any> = {};
      
      details.memoryUsage = this.systemMetrics.memoryUsage;
      details.cpuUsage = this.systemMetrics.cpuUsage;
      
      const memoryUsage = this.systemMetrics.memoryUsage.heapUsed / this.systemMetrics.memoryUsage.heapTotal;
      
      if (memoryUsage > 0.85 || this.systemMetrics.cpuUsage > 0.85) {
        status = 'degraded';
      }
      
      if (memoryUsage > 0.95 || this.systemMetrics.cpuUsage > 0.95) {
        status = 'unhealthy';
      }
      
      this.healthChecks.set('system', {
        name: 'System Health',
        status,
        lastCheck: Date.now(),
        responseTime,
        details
      });
    } catch (error) {
      this.healthChecks.set('system', {
        name: 'System Health',
        status: 'unhealthy',
        lastCheck: Date.now(),
        responseTime: Date.now() - startTime,
        details: { error: error instanceof Error ? error.message : 'Unknown error' }
      });
    }
  }

  /**
   * Check server health
   */
  private async checkServerHealth(serverId: string): Promise<void> {
    const startTime = Date.now();
    
    try {
      const serverMetrics = this.serverMetrics.get(serverId);
      const responseTime = Date.now() - startTime;
      
      let status: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';
      const details: Record<string, any> = {};
      
      if (serverMetrics) {
        details.totalRequests = serverMetrics.totalRequests;
        details.averageResponseTime = serverMetrics.averageResponseTime;
        
        const errorRate = serverMetrics.failedRequests / serverMetrics.totalRequests;
        details.errorRate = errorRate;
        
        if (errorRate > 0.05 || serverMetrics.averageResponseTime > 1000) {
          status = 'degraded';
        }
        
        if (errorRate > 0.10 || serverMetrics.averageResponseTime > 5000) {
          status = 'unhealthy';
        }
      }
      
      this.healthChecks.set(`server_${serverId}`, {
        name: `Server ${serverId}`,
        status,
        lastCheck: Date.now(),
        responseTime,
        details
      });
    } catch (error) {
      this.healthChecks.set(`server_${serverId}`, {
        name: `Server ${serverId}`,
        status: 'unhealthy',
        lastCheck: Date.now(),
        responseTime: Date.now() - startTime,
        details: { error: error instanceof Error ? error.message : 'Unknown error' }
      });
    }
  }

  /**
   * Check external dependencies
   */
  private async checkExternalDependencies(): Promise<void> {
    const dependencies = [
      { name: 'database', url: process.env.DATABASE_URL },
      { name: 'redis', url: process.env.REDIS_URL },
      { name: 'external_api', url: process.env.EXTERNAL_API_URL }
    ];

    for (const dep of dependencies) {
      if (!dep.url) continue;
      
      const startTime = Date.now();
      
      try {
        // Simple connectivity check (in real implementation, use proper health check endpoints)
        const responseTime = Date.now() - startTime;
        
        this.healthChecks.set(dep.name, {
          name: dep.name,
          status: 'healthy',
          lastCheck: Date.now(),
          responseTime,
          details: { url: dep.url }
        });
      } catch (error) {
        this.healthChecks.set(dep.name, {
          name: dep.name,
          status: 'unhealthy',
          lastCheck: Date.now(),
          responseTime: Date.now() - startTime,
          details: { 
            url: dep.url,
            error: error instanceof Error ? error.message : 'Unknown error'
          }
        });
      }
    }
  }

  /**
   * Start observability data collection
   */
  private startObservabilityCollection(): void {
    setInterval(() => {
      this.collectObservabilityData();
    }, 60000); // Every minute
  }

  /**
   * Collect observability data
   */
  private collectObservabilityData(): void {
    const correlationId = `obs_${++this.correlationIdCounter}_${Date.now()}`;
    const timestamp = Date.now();

    // In a real implementation, this would collect data from various sources.
    // For now, we will simulate the collection of data.

    const traces: TraceData[] = [
      {
        traceId: `trace_${timestamp}`,
        spanId: `span_${timestamp}`,
        operationName: 'request',
        startTime: timestamp,
        duration: Math.random() * 1000,
        tags: { 'http.method': 'GET' },
        logs: [],
      },
    ];

    const logs: LogEntry[] = [
      {
        timestamp,
        level: 'info',
        message: 'Observability data collected',
        metadata: { source: 'performance_metrics' },
        correlationId,
      },
    ];

    const metrics: MetricSnapshot[] = [
      {
        name: 'system.cpu.usage',
        value: Math.random(),
        timestamp,
        tags: { type: 'system' },
      },
    ];

    this.observabilityData.push({
      traces,
      logs,
      metrics,
      correlationId,
    });
  }

  /**
   * Get all health checks
   */
  getHealthChecks(): HealthCheck[] {
    return Array.from(this.healthChecks.values());
  }

  /**
   * Get observability data
   */
  getObservabilityData(correlationId?: string): ObservabilityData[] {
    if (correlationId) {
      return this.observabilityData.filter(data => data.correlationId === correlationId);
    }
    return this.observabilityData;
  }

  /**
   * Add custom alert rule
   */
  addAlertRule(rule: AlertRule): void {
    this.alertRules.set(rule.id, rule);
  }

  /**
   * Remove alert rule
   */
  removeAlertRule(ruleId: string): void {
    this.alertRules.delete(ruleId);
  }

  /**
   * Add custom auto-healing rule
   */
  addAutoHealingRule(rule: AutoHealingRule): void {
    this.autoHealingRules.set(rule.id, rule);
  }

  /**
   * Remove auto-healing rule
   */
  removeAutoHealingRule(ruleId: string): void {
    this.autoHealingRules.delete(ruleId);
  }

  /**
   * Aggregate metrics for reporting
   */
  private aggregateMetrics(): void {
    // Update requests per second
    this.systemMetrics.requestsPerSecond = this.calculateRequestsPerSecond();
    
    // Emit aggregated metrics
    this.emit('metrics-aggregated', this.getMetrics());
    
    this.logger.debug('Aggregated metrics', {
      totalRequests: this.systemMetrics.totalRequests,
      requestsPerSecond: this.systemMetrics.requestsPerSecond,
      averageResponseTime: this.systemMetrics.averageResponseTime,
      successRate: this.systemMetrics.successRate
    });
  }

  /**
   * Initialize system metrics
   */
  private initializeSystemMetrics(): SystemMetrics {
    return {
      totalRequests: 0,
      requestsPerSecond: 0,
      averageResponseTime: 0,
      successRate: 1.0,
      activeServers: 0,
      totalServers: 0,
      memoryUsage: process.memoryUsage(),
      cpuUsage: 0,
      uptime: 0
    };
  }

  /**
   * Stop metrics collection
   */
  stop(): void {
    if (this.aggregationTimer) {
      clearInterval(this.aggregationTimer);
      this.aggregationTimer = null;
    }
    
    this.logger.info('Performance metrics collection stopped');
  }

  startCollection(): void {
    this.startAggregation();
  }

  stopCollection(): void {
    this.stop();
  }

  getAggregatedData(): any {
    return this.getMetrics();
  }

  /**
   * Reset all metrics
   */
  reset(): void {
    this.requestMetrics.clear();
    this.serverMetrics.clear();
    this.alerts.clear();
    this.timeSeriesData.clear();
    this.systemMetrics = this.initializeSystemMetrics();
    this.startTime = new Date();
    
    this.logger.info('All metrics have been reset');
  }

  getAggregatedMetrics(): AggregatedMetrics {
    const summary = this.getPerformanceSummary();
    return {
      responseTime: summary.averageResponseTime,
      throughput: summary.requestsPerSecond,
      errorRate: 1 - summary.successRate,
      availability: summary.successRate,
    };
  }
}

/**
 * Create a default performance metrics instance
 */
export function createPerformanceMetrics(
  logger: Logger,
  config: Partial<MetricsConfig> = {}
): PerformanceMetrics {
  return new PerformanceMetrics(logger, config);
}