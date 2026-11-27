import * as fs from 'fs';
import * as path from 'path';
import { globalNotificationSystem } from './NotificationSystem.js';
import { EventEmitter } from 'events';

// Phase 2: Observability System
export interface Metric {
  name: string;
  value: number;
  unit: string;
  timestamp: string;
  tags: Record<string, string>;
}

export interface TraceSpan {
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  operationName: string;
  startTime: string;
  endTime?: string;
  duration?: number;
  status: 'started' | 'completed' | 'failed';
  tags: Record<string, string>;
  logs: Array<{
    timestamp: string;
    level: 'debug' | 'info' | 'warn' | 'error';
    message: string;
    fields?: Record<string, any>;
  }>;
}

export interface Alert {
  id: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  timestamp: string;
  source: string;
  resolved: boolean;
  resolvedAt?: string;
  metadata: Record<string, any>;
}

export interface PerformanceProfile {
  operation: string;
  samples: number;
  averageDuration: number;
  minDuration: number;
  maxDuration: number;
  p50: number;
  p95: number;
  p99: number;
  errorRate: number;
  throughput: number; // operations per second
}

export class ObservabilitySystem extends EventEmitter {
  private metrics: Map<string, Metric[]> = new Map();
  private traces: Map<string, TraceSpan[]> = new Map();
  private alerts: Map<string, Alert> = new Map();
  private profiles: Map<string, PerformanceProfile> = new Map();
  private dataDir: string;
  private retentionDays: number;

  constructor(dataDir: string = './data/observability', retentionDays: number = 30) {
    super();
    this.dataDir = dataDir;
    this.retentionDays = retentionDays;
    this.ensureDataDir();
    this.loadPersistedData();
    this.startCleanupTimer();
  }

  private ensureDataDir(): void {
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
  }

  private loadPersistedData(): void {
    try {
      const metricsFile = path.join(this.dataDir, 'metrics.json');
      if (fs.existsSync(metricsFile)) {
        const data = JSON.parse(fs.readFileSync(metricsFile, 'utf8'));
        this.metrics = new Map(data.metrics || []);
      }

      const tracesFile = path.join(this.dataDir, 'traces.json');
      if (fs.existsSync(tracesFile)) {
        const data = JSON.parse(fs.readFileSync(tracesFile, 'utf8'));
        this.traces = new Map(data.traces || []);
      }

      const alertsFile = path.join(this.dataDir, 'alerts.json');
      if (fs.existsSync(alertsFile)) {
        const data = JSON.parse(fs.readFileSync(alertsFile, 'utf8'));
        this.alerts = new Map(data.alerts || []);
      }
    } catch (error) {
      console.warn('Failed to load observability data:', error);
    }
  }

  private persistData(): void {
    try {
      // Persist metrics
      const metricsData = {
        metrics: Array.from(this.metrics.entries()),
        lastUpdated: new Date().toISOString()
      };
      fs.writeFileSync(
        path.join(this.dataDir, 'metrics.json'),
        JSON.stringify(metricsData, null, 2)
      );

      // Persist traces
      const tracesData = {
        traces: Array.from(this.traces.entries()),
        lastUpdated: new Date().toISOString()
      };
      fs.writeFileSync(
        path.join(this.dataDir, 'traces.json'),
        JSON.stringify(tracesData, null, 2)
      );

      // Persist alerts
      const alertsData = {
        alerts: Array.from(this.alerts.entries()),
        lastUpdated: new Date().toISOString()
      };
      fs.writeFileSync(
        path.join(this.dataDir, 'alerts.json'),
        JSON.stringify(alertsData, null, 2)
      );
    } catch (error) {
      console.error('Failed to persist observability data:', error);
    }
  }

  private startCleanupTimer(): void {
    // Clean up old data every hour
    setInterval(() => {
      this.cleanupOldData();
    }, 60 * 60 * 1000);
  }

  private cleanupOldData(): void {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - this.retentionDays);
    const cutoffTimestamp = cutoffDate.toISOString();

    // Clean up metrics
    for (const [metricName, metricList] of this.metrics.entries()) {
      const filtered = metricList.filter(metric => metric.timestamp > cutoffTimestamp);
      if (filtered.length !== metricList.length) {
        this.metrics.set(metricName, filtered);
      }
    }

    // Clean up traces
    for (const [traceId, spans] of this.traces.entries()) {
      const hasRecentSpans = spans.some(span => span.startTime > cutoffTimestamp);
      if (!hasRecentSpans) {
        this.traces.delete(traceId);
      }
    }

    // Clean up resolved alerts
    for (const [alertId, alert] of this.alerts.entries()) {
      if (alert.resolved && alert.resolvedAt && alert.resolvedAt < cutoffTimestamp) {
        this.alerts.delete(alertId);
      }
    }

    this.persistData();
  }

  // Metrics API
  recordMetric(name: string, value: number, unit: string = 'count', tags: Record<string, string> = {}): void {
    const metric: Metric = {
      name,
      value,
      unit,
      timestamp: new Date().toISOString(),
      tags
    };

    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }
    this.metrics.get(name)!.push(metric);

    // Keep only last 1000 metrics per name to prevent memory issues
    const metricList = this.metrics.get(name)!;
    if (metricList.length > 1000) {
      metricList.splice(0, metricList.length - 1000);
    }
  }

  getMetrics(name: string, since?: string, until?: string): Metric[] {
    const metrics = this.metrics.get(name) || [];
    
    if (!since && !until) {
      return metrics;
    }

    return metrics.filter(metric => {
      if (since && metric.timestamp < since) return false;
      if (until && metric.timestamp > until) return false;
      return true;
    });
  }

  getMetricSummary(name: string, since?: string): {
    count: number;
    sum: number;
    average: number;
    min: number;
    max: number;
    latest: number;
  } {
    const metrics = this.getMetrics(name, since);
    
    if (metrics.length === 0) {
      return { count: 0, sum: 0, average: 0, min: 0, max: 0, latest: 0 };
    }

    const values = metrics.map(m => m.value);
    const sum = values.reduce((a, b) => a + b, 0);
    
    return {
      count: metrics.length,
      sum,
      average: sum / metrics.length,
      min: Math.min(...values),
      max: Math.max(...values),
      latest: values[values.length - 1]
    };
  }

  // Tracing API
  startTrace(operationName: string, tags: Record<string, string> = {}): string {
    const traceId = `trace_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const spanId = `span_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const span: TraceSpan = {
      traceId,
      spanId,
      operationName,
      startTime: new Date().toISOString(),
      status: 'started',
      tags,
      logs: []
    };

    if (!this.traces.has(traceId)) {
      this.traces.set(traceId, []);
    }
    this.traces.get(traceId)!.push(span);

    return traceId;
  }

  addSpan(traceId: string, operationName: string, parentSpanId?: string, tags: Record<string, string> = {}): string {
    const spanId = `span_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const span: TraceSpan = {
      traceId,
      spanId,
      parentSpanId,
      operationName,
      startTime: new Date().toISOString(),
      status: 'started',
      tags,
      logs: []
    };

    if (!this.traces.has(traceId)) {
      this.traces.set(traceId, []);
    }
    this.traces.get(traceId)!.push(span);

    return spanId;
  }

  finishSpan(traceId: string, spanId: string, status: 'completed' | 'failed' = 'completed'): void {
    const spans = this.traces.get(traceId);
    if (!spans) return;

    const span = spans.find(s => s.spanId === spanId);
    if (!span) return;

    span.endTime = new Date().toISOString();
    span.status = status;
    span.duration = new Date(span.endTime).getTime() - new Date(span.startTime).getTime();

    // Record performance metric
    this.recordMetric(
      `span_duration_${span.operationName}`,
      span.duration,
      'ms',
      { status, ...span.tags }
    );
  }

  addSpanLog(traceId: string, spanId: string, level: 'debug' | 'info' | 'warn' | 'error', message: string, fields?: Record<string, any>): void {
    const spans = this.traces.get(traceId);
    if (!spans) return;

    const span = spans.find(s => s.spanId === spanId);
    if (!span) return;

    span.logs.push({
      timestamp: new Date().toISOString(),
      level,
      message,
      fields
    });
  }

  getTrace(traceId: string): TraceSpan[] {
    return this.traces.get(traceId) || [];
  }

  getTraces(since?: string, operationName?: string): TraceSpan[][] {
    const allTraces = Array.from(this.traces.values());
    
    return allTraces.filter(spans => {
      if (spans.length === 0) return false;
      
      const rootSpan = spans[0];
      if (since && rootSpan.startTime < since) return false;
      if (operationName && !spans.some(span => span.operationName === operationName)) return false;
      
      return true;
    });
  }

  // Alerting API
  createAlert(severity: 'low' | 'medium' | 'high' | 'critical', title: string, description: string, source: string, metadata: Record<string, any> = {}): string {
    const alertId = `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const alert: Alert = {
      id: alertId,
      severity,
      title,
      description,
      timestamp: new Date().toISOString(),
      source,
      resolved: false,
      metadata
    };

    this.alerts.set(alertId, alert);
    
    // Record alert metric
    this.recordMetric('alerts_created', 1, 'count', { severity, source });

    globalNotificationSystem.sendNotification({
      type: 'alert',
      channel: 'console',
      title,
      message: description,
      severity,
      metadata: { ...metadata, alertId },
    });
    
    return alertId;
  }

  resolveAlert(alertId: string): boolean {
    const alert = this.alerts.get(alertId);
    if (!alert || alert.resolved) return false;

    alert.resolved = true;
    alert.resolvedAt = new Date().toISOString();
    
    // Record resolution metric
    this.recordMetric('alerts_resolved', 1, 'count', { severity: alert.severity, source: alert.source });
    
    return true;
  }

  getAlerts(resolved?: boolean, severity?: string, source?: string): Alert[] {
    const alerts = Array.from(this.alerts.values());
    
    return alerts.filter(alert => {
      if (resolved !== undefined && alert.resolved !== resolved) return false;
      if (severity && alert.severity !== severity) return false;
      if (source && alert.source !== source) return false;
      return true;
    });
  }

  // Performance Profiling API
  updatePerformanceProfile(operation: string, duration: number, success: boolean): void {
    let profile = this.profiles.get(operation);
    
    if (!profile) {
      profile = {
        operation,
        samples: 0,
        averageDuration: 0,
        minDuration: duration,
        maxDuration: duration,
        p50: duration,
        p95: duration,
        p99: duration,
        errorRate: 0,
        throughput: 0
      };
      this.profiles.set(operation, profile);
    }

    // Update basic stats
    profile.samples++;
    profile.minDuration = Math.min(profile.minDuration, duration);
    profile.maxDuration = Math.max(profile.maxDuration, duration);
    
    // Update average (running average)
    profile.averageDuration = ((profile.averageDuration * (profile.samples - 1)) + duration) / profile.samples;
    
    // Update error rate
    if (!success) {
      profile.errorRate = ((profile.errorRate * (profile.samples - 1)) + 1) / profile.samples;
    } else {
      profile.errorRate = (profile.errorRate * (profile.samples - 1)) / profile.samples;
    }

    // Calculate throughput (operations per second over last minute)
    const recentMetrics = this.getMetrics(`span_duration_${operation}`, 
      new Date(Date.now() - 60000).toISOString()
    );
    profile.throughput = recentMetrics.length / 60;

    // Update percentiles (simplified calculation)
    const recentDurations = recentMetrics.map(m => m.value).sort((a, b) => a - b);
    if (recentDurations.length > 0) {
      profile.p50 = recentDurations[Math.floor(recentDurations.length * 0.5)];
      profile.p95 = recentDurations[Math.floor(recentDurations.length * 0.95)];
      profile.p99 = recentDurations[Math.floor(recentDurations.length * 0.99)];
    }
  }

  getPerformanceProfile(operation: string): PerformanceProfile | undefined {
    return this.profiles.get(operation);
  }

  getAllPerformanceProfiles(): PerformanceProfile[] {
    return Array.from(this.profiles.values());
  }

  // Health Check API
  getSystemHealth(): {
    status: 'healthy' | 'degraded' | 'unhealthy';
    score: number;
    checks: Array<{
      name: string;
      status: 'pass' | 'fail' | 'warn';
      message: string;
      duration: number;
    }>;
    timestamp: string;
  } {
    const checks: Array<{
      name: string;
      status: 'pass' | 'fail' | 'warn';
      message: string;
      duration: number;
    }> = [];
    let overallStatus: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';

    // Check recent error rates
    const recentAlerts = this.getAlerts(false).filter(alert => {
      const alertTime = new Date(alert.timestamp).getTime();
      const fiveMinutesAgo = Date.now() - (5 * 60 * 1000);
      return alertTime > fiveMinutesAgo;
    });

    const criticalAlerts = recentAlerts.filter(a => a.severity === 'critical').length;
    const highAlerts = recentAlerts.filter(a => a.severity === 'high').length;

    if (criticalAlerts > 0) {
      checks.push({
        name: 'critical_alerts',
        status: 'fail',
        message: `${criticalAlerts} critical alerts in last 5 minutes`,
        duration: 0
      });
      overallStatus = 'unhealthy';
    } else if (highAlerts > 2) {
      checks.push({
        name: 'high_alerts',
        status: 'warn',
        message: `${highAlerts} high severity alerts in last 5 minutes`,
        duration: 0
      });
      if (overallStatus === 'healthy') overallStatus = 'degraded';
    } else {
      checks.push({
        name: 'alerts',
        status: 'pass',
        message: 'Alert levels are normal',
        duration: 0
      });
    }

    // Check performance profiles
    const profiles = this.getAllPerformanceProfiles();
    const highErrorRateProfiles = profiles.filter(p => p.errorRate > 0.1);
    
    if (highErrorRateProfiles.length > 0) {
      checks.push({
        name: 'error_rates',
        status: 'warn',
        message: `${highErrorRateProfiles.length} operations have error rate > 10%`,
        duration: 0
      });
      if (overallStatus === 'healthy') overallStatus = 'degraded';
    } else {
      checks.push({
        name: 'error_rates',
        status: 'pass',
        message: 'Error rates are within acceptable limits',
        duration: 0
      });
    }

    return {
      status: overallStatus,
      score: 100 - (criticalAlerts * 20) - (highAlerts * 5),
      checks,
      timestamp: new Date().toISOString()
    };
  }

  // Dashboard Data API
  getDashboardData(timeRange: string = '1h'): {
    metrics: Record<string, any>;
    traces: number;
    alerts: {
      active: number;
      byseverity: Record<string, number>;
    };
    performance: PerformanceProfile[];
    health: any;
  } {
    const since = new Date();
    switch (timeRange) {
      case '1h':
        since.setHours(since.getHours() - 1);
        break;
      case '24h':
        since.setDate(since.getDate() - 1);
        break;
      case '7d':
        since.setDate(since.getDate() - 7);
        break;
    }
    const sinceStr = since.toISOString();

    // Aggregate metrics
    const metricsData: Record<string, any> = {};
    for (const [name, _] of this.metrics) {
      metricsData[name] = this.getMetricSummary(name, sinceStr);
    }

    // Count traces
    const recentTraces = this.getTraces(sinceStr);

    // Alert summary
    const activeAlerts = this.getAlerts(false);
    const alertsBySeverity: Record<string, number> = {};
    for (const alert of activeAlerts) {
      alertsBySeverity[alert.severity] = (alertsBySeverity[alert.severity] || 0) + 1;
    }

    return {
      metrics: metricsData,
      traces: recentTraces.length,
      alerts: {
        active: activeAlerts.length,
        byseverity: alertsBySeverity
      },
      performance: this.getAllPerformanceProfiles(),
      health: this.getSystemHealth()
    };
  }

  // Utility method to wrap function execution with observability
  async instrument<T>(
    operationName: string,
    fn: (traceId: string, spanId: string) => Promise<T>,
    tags: Record<string, string> = {}
  ): Promise<T> {
    const traceId = this.startTrace(operationName, tags);
    const spans = this.traces.get(traceId)!;
    const spanId = spans[0].spanId;
    
    const startTime = Date.now();
    
    try {
      const result = await fn(traceId, spanId);
      const duration = Date.now() - startTime;
      
      this.finishSpan(traceId, spanId, 'completed');
      this.updatePerformanceProfile(operationName, duration, true);
      
      return result;
    } catch (error: any) {
      const duration = Date.now() - startTime;
      
      this.addSpanLog(traceId, spanId, 'error', error.message, { error: error.stack });
      this.finishSpan(traceId, spanId, 'failed');
      this.updatePerformanceProfile(operationName, duration, false);
      
      // Create alert for failures
      this.createAlert(
        'medium',
        `Operation Failed: ${operationName}`,
        error.message,
        'observability_system',
        { traceId, spanId, operation: operationName }
      );
      
      throw error;
    }
  }
}

// Global instance
export const globalObservability = new ObservabilitySystem();