import { EventEmitter } from 'events';
import { ObservabilitySystem, globalObservability } from './ObservabilitySystem.js';
import { PerformanceMetrics } from '../monitoring/PerformanceMetrics.js';
import { Logger } from '../utils/Logger.js';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Real-Time Monitoring System with Auto-Healing and Intelligent Alerting
 * Provides comprehensive real-time monitoring with predictive capabilities
 */

export interface MonitoringAlert {
  id: string;
  type: 'performance' | 'resource' | 'security' | 'system' | 'quality';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  message: string;
  details: any;
  timestamp: string;
  source: string;
  threshold: number;
  currentValue: number;
  trend: 'increasing' | 'decreasing' | 'stable';
  autoHealingEnabled: boolean;
  autoHealingAttempted: boolean;
  resolved: boolean;
  acknowledged: boolean;
}

export interface AutoHealingRule {
  id: string;
  name: string;
  description: string;
  triggerConditions: string[];
  actions: {
    type: 'restart' | 'scale' | 'optimize' | 'cleanup' | 'notify';
    parameters: any;
    timeout: number;
  }[];
  enabled: boolean;
  maxAttempts: number;
  cooldownPeriod: number;
  successRate: number;
}

export interface MonitoringConfiguration {
  enableRealTimeMonitoring: boolean;
  enableAutoHealing: boolean;
  enablePredictiveAlerting: boolean;
  refreshInterval: number;
  alertThresholds: {
    [key: string]: {
      warning: number;
      critical: number;
    };
  };
  autoHealingRules: AutoHealingRule[];
  notificationChannels: string[];
  dataRetentionPeriod: number;
}

export class RealTimeMonitoringSystem extends EventEmitter {
  private logger: Logger;
  private config: MonitoringConfiguration;
  private performanceMetrics: PerformanceMetrics;
  private alerts: Map<string, MonitoringAlert> = new Map();
  private autoHealingRules: Map<string, AutoHealingRule> = new Map();
  private monitoringTimer?: NodeJS.Timeout;
  private isRunning = false;
  private dataDir: string;
  private healingAttempts: Map<string, number> = new Map();
  private lastHealingAttempt: Map<string, number> = new Map();

  constructor(
    config: Partial<MonitoringConfiguration> = {},
    logger: Logger = new Logger({}, 'RealTimeMonitoringSystem'),
    dataDir: string = './data/monitoring'
  ) {
    super();
    this.logger = logger;
    this.dataDir = dataDir;
    this.performanceMetrics = new PerformanceMetrics(this.logger);
    
    this.config = {
      enableRealTimeMonitoring: true,
      enableAutoHealing: true,
      enablePredictiveAlerting: true,
      refreshInterval: 5000, // 5 seconds
      alertThresholds: {
        'cpu_usage': { warning: 70, critical: 90 },
        'memory_usage': { warning: 80, critical: 95 },
        'disk_usage': { warning: 85, critical: 95 },
        'response_time': { warning: 1000, critical: 5000 },
        'error_rate': { warning: 5, critical: 10 }
      },
      autoHealingRules: [],
      notificationChannels: ['console', 'log'],
      dataRetentionPeriod: 86400000, // 24 hours
      ...config
    };

    this.initializeAutoHealingRules();
    this.ensureDataDirectory();
    this.loadPersistedData();
  }

  /**
   * Start real-time monitoring
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      this.logger.warn('Real-time monitoring is already running');
      return;
    }

    try {
      this.logger.info('Starting real-time monitoring system');
      this.isRunning = true;

      // Start monitoring cycle
      this.monitoringTimer = setInterval(() => {
        this.runMonitoringCycle().catch(error => {
          this.logger.error('Error in monitoring cycle', { error: error.message });
        });
      }, this.config.refreshInterval);

      // Initial monitoring run
      await this.runMonitoringCycle();

      this.emit('started');
      this.logger.info('Real-time monitoring system started successfully');
    } catch (error) {
      this.logger.error('Failed to start real-time monitoring', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      throw error;
    }
  }

  /**
   * Stop real-time monitoring
   */
  async stop(): Promise<void> {
    if (!this.isRunning) {
      this.logger.warn('Real-time monitoring is not running');
      return;
    }

    try {
      this.logger.info('Stopping real-time monitoring system');
      this.isRunning = false;

      if (this.monitoringTimer) {
        clearInterval(this.monitoringTimer);
        this.monitoringTimer = undefined;
      }

      await this.persistData();
      this.emit('stopped');
      this.logger.info('Real-time monitoring system stopped successfully');
    } catch (error) {
      this.logger.error('Error stopping real-time monitoring', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      throw error;
    }
  }

  /**
   * Get current system status
   */
  getSystemStatus(): any {
    const activeAlerts = Array.from(this.alerts.values()).filter(alert => !alert.resolved);
    const criticalAlerts = activeAlerts.filter(alert => alert.severity === 'critical');
    const warningAlerts = activeAlerts.filter(alert => alert.severity === 'medium');

    return {
      isRunning: this.isRunning,
      totalAlerts: activeAlerts.length,
      criticalAlerts: criticalAlerts.length,
      warningAlerts: warningAlerts.length,
      autoHealingEnabled: this.config.enableAutoHealing,
      lastUpdate: new Date().toISOString(),
      systemHealth: this.calculateSystemHealth()
    };
  }

  /**
   * Get dashboard data
   */
  getDashboard(): any {
    return this.getSystemStatus();
  }
 
  /**
   * Get active alerts
   */
  getActiveAlerts(): MonitoringAlert[] {
    return Array.from(this.alerts.values())
      .filter(alert => !alert.resolved)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  /**
   * Get auto-healing rules
   */
  getAutoHealingRules(): AutoHealingRule[] {
    return Array.from(this.autoHealingRules.values());
  }

  /**
   * Add auto-healing rule
   */
  addAutoHealingRule(rule: AutoHealingRule): void {
    this.autoHealingRules.set(rule.id, rule);
    this.logger.info('Added auto-healing rule', { ruleId: rule.id, ruleName: rule.name });
  }

  /**
   * Remove auto-healing rule
   */
  removeAutoHealingRule(ruleId: string): void {
    if (this.autoHealingRules.delete(ruleId)) {
      this.logger.info('Removed auto-healing rule', { ruleId });
    }
  }

  /**
   * Acknowledge alert
   */
  acknowledgeAlert(alertId: string): void {
    const alert = this.alerts.get(alertId);
    if (alert) {
      alert.acknowledged = true;
      this.logger.info('Alert acknowledged', { alertId, alertTitle: alert.title });
      this.emit('alertAcknowledged', alert);
    }
  }

  /**
   * Resolve alert
   */
  resolveAlert(alertId: string): void {
    const alert = this.alerts.get(alertId);
    if (alert) {
      alert.resolved = true;
      this.logger.info('Alert resolved', { alertId, alertTitle: alert.title });
      this.emit('alertResolved', alert);
    }
  }

  /**
   * Update configuration
   */
  updateConfiguration(newConfig: Partial<MonitoringConfiguration>): void {
    this.config = { ...this.config, ...newConfig };
    this.logger.info('Configuration updated');
  }

  /**
   * Get system health score (0-100)
   */
  getHealthScore(): number {
    return this.calculateSystemHealth();
  }

  /**
   * Add auto-healing rule (alias for addAutoHealingRule)
   */
  addRule(rule: AutoHealingRule): void {
    this.addAutoHealingRule(rule);
  }

  removeRule(ruleId: string): void {
    this.removeAutoHealingRule(ruleId);
  }
 
  /**
   * Get predictive alerts based on trend analysis
   */
  getPredictiveAlerts(): MonitoringAlert[] {
    const predictiveAlerts: MonitoringAlert[] = [];
    
    try {
      // Get current metrics for trend analysis
      const currentMetrics = this.performanceMetrics.getMetrics();
      const trends = this.analyzeTrends(currentMetrics);
      
      // Generate predictive alerts based on trends
      trends.forEach(trend => {
        if (trend.severity === 'high' || trend.severity === 'critical') {
          const alert: MonitoringAlert = {
             id: this.generateAlertId(),
             type: 'performance',
             severity: trend.severity as 'high' | 'critical',
             title: `Predictive Alert: ${trend.metric}`,
             description: `Trend analysis indicates potential issue with ${trend.metric}. ${trend.description}`,
             message: `Predictive alert for ${trend.metric}`,
             details: {
               metric: trend.metric,
               trendDirection: trend.direction,
               analysisType: 'predictive',
               confidence: trend.confidence || 0.8
             },
             timestamp: new Date().toISOString(),
             source: 'PredictiveAnalysis',
             threshold: trend.threshold || 0,
             currentValue: trend.currentValue || 0,
             trend: trend.direction || 'increasing',
             autoHealingEnabled: true,
             autoHealingAttempted: false,
             resolved: false,
             acknowledged: false
           };
          predictiveAlerts.push(alert);
        }
      });
    } catch (error) {
      this.logger.error('Error generating predictive alerts', { error });
    }
    
    return predictiveAlerts;
  }

  /**
   * Run monitoring cycle
   */
  private async runMonitoringCycle(): Promise<void> {
    try {
      // Collect current metrics
      const metrics = await this.collectMetrics();
      
      // Check for threshold violations
      await this.checkThresholds(metrics);
      
      // Run predictive alerting
      if (this.config.enablePredictiveAlerting) {
        await this.runPredictiveAlerting(metrics);
      }
      
      // Process auto-healing
      if (this.config.enableAutoHealing) {
        await this.processAutoHealing();
      }
      
      // Clean old data
      this.cleanOldData();
      
    } catch (error) {
      this.logger.error('Error in monitoring cycle', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
    }
  }

  /**
   * Collect current metrics
   */
  private async collectMetrics(): Promise<any> {
    try {
      const observabilityData = globalObservability.getSystemHealth();
      const performanceData = this.performanceMetrics.getAggregatedMetrics();
      
      return {
        timestamp: new Date().toISOString(),
        observability: observabilityData,
        performance: performanceData,
        system: {
          uptime: process.uptime(),
          memory: process.memoryUsage(),
          cpu: process.cpuUsage()
        }
      };
    } catch (error) {
      this.logger.error('Error collecting metrics', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      return {};
    }
  }

  /**
   * Check thresholds and create alerts
   */
  private async checkThresholds(metrics: any): Promise<void> {
    for (const [metricName, thresholds] of Object.entries(this.config.alertThresholds)) {
      const value = this.extractMetricValue(metrics, metricName);
      if (value !== null) {
        await this.evaluateThreshold(metricName, value, thresholds);
      }
    }
  }

  /**
   * Extract metric value from collected data
   */
  private extractMetricValue(metrics: any, metricName: string): number | null {
    // Implementation depends on metric structure
    // This is a simplified version
    switch (metricName) {
      case 'cpu_usage':
        return metrics.system?.cpu?.user || 0;
      case 'memory_usage':
        return metrics.system?.memory ? 
          (metrics.system.memory.heapUsed / metrics.system.memory.heapTotal) * 100 : 0;
      case 'response_time':
        return metrics.performance?.averageResponseTime || 0;
      case 'error_rate':
        return metrics.performance?.errorRate || 0;
      default:
        return null;
    }
  }

  /**
   * Evaluate threshold and create alert if needed
   */
  private async evaluateThreshold(
    metricName: string, 
    value: number, 
    thresholds: { warning: number; critical: number }
  ): Promise<void> {
    let severity: 'low' | 'medium' | 'high' | 'critical' | null = null;
    
    if (value >= thresholds.critical) {
      severity = 'critical';
    } else if (value >= thresholds.warning) {
      severity = 'medium';
    }
    
    if (severity) {
      await this.createAlert({
        type: this.getAlertType(metricName),
        severity,
        title: `${metricName} threshold exceeded`,
        description: `${metricName} is ${value}, threshold: ${severity === 'critical' ? thresholds.critical : thresholds.warning}`,
        message: `${metricName} threshold exceeded`,
        details: {
          metricName,
          currentValue: value,
          thresholdValue: severity === 'critical' ? thresholds.critical : thresholds.warning,
          severityLevel: severity,
          alertType: 'threshold'
        },
        source: 'threshold_monitor',
        threshold: severity === 'critical' ? thresholds.critical : thresholds.warning,
        currentValue: value,
        trend: 'stable' // Would be calculated from historical data
      });
    }
  }

  /**
   * Get alert type based on metric name
   */
  private getAlertType(metricName: string): 'performance' | 'resource' | 'security' | 'system' | 'quality' {
    if (metricName.includes('cpu') || metricName.includes('memory') || metricName.includes('disk')) {
      return 'resource';
    }
    if (metricName.includes('response') || metricName.includes('error')) {
      return 'performance';
    }
    return 'system';
  }

  /**
   * Create new alert
   */
  private async createAlert(alertData: Partial<MonitoringAlert>): Promise<void> {
    const alert: MonitoringAlert = {
      id: this.generateAlertId(),
      timestamp: new Date().toISOString(),
      autoHealingEnabled: this.config.enableAutoHealing,
      autoHealingAttempted: false,
      resolved: false,
      acknowledged: false,
      ...alertData
    } as MonitoringAlert;
    
    this.alerts.set(alert.id, alert);
    this.logger.warn('Alert created', { 
      alertId: alert.id, 
      title: alert.title, 
      severity: alert.severity 
    });
    
    this.emit('alertCreated', alert);
    await this.sendNotification(alert);
  }

  /**
   * Run predictive alerting
   */
  private async runPredictiveAlerting(metrics: any): Promise<void> {
    // This is a placeholder. In a real implementation, this would use a more
    // sophisticated prediction model.
    const predictions = this.analyzeTrends(metrics);
    for (const prediction of predictions) {
      if (prediction.confidence > 0.75) {
        await this.createAlert({
          type: 'performance',
          severity: 'high',
          title: 'Predictive Alert: Potential Performance Issue',
          description: `Predicted ${prediction.issue} in the next ${prediction.timeframe}.`,
          source: 'predictive_engine',
          threshold: 0,
          currentValue: prediction.confidence,
          trend: 'increasing',
        });
      }
    }
  }

  /**
   * Analyze trends for predictive alerting
   */
  private analyzeTrends(metrics: any): any[] {
    // Simplified trend analysis
    const predictions = [];
    
    // Example: Memory usage trend
    const memoryUsage = this.extractMetricValue(metrics, 'memory_usage');
    if (memoryUsage && memoryUsage > 60) {
      predictions.push({
        issue: 'memory exhaustion',
        confidence: (memoryUsage - 60) / 40, // Simple confidence calculation
        timeframe: '30 minutes'
      });
    }
    
    return predictions;
  }

  /**
   * Process auto-healing
   */
  private async processAutoHealing(): Promise<void> {
    const activeAlerts = this.getActiveAlerts();
    
    for (const alert of activeAlerts) {
      if (alert.autoHealingEnabled && !alert.autoHealingAttempted) {
        await this.attemptAutoHealing(alert);
      }
    }
  }

  /**
   * Attempt auto-healing for an alert
   */
  private async attemptAutoHealing(alert: MonitoringAlert): Promise<void> {
    try {
      const applicableRules = this.findApplicableHealingRules(alert);

      for (const rule of applicableRules) {
        if (this.canAttemptHealing(rule)) {
          this.logger.info(`Attempting to execute healing rule: ${rule.name}`);
          await this.executeHealingRule(rule, alert);
          alert.autoHealingAttempted = true;
          break; // Only execute one rule per cycle
        }
      }
    } catch (error) {
      this.logger.error('Error in auto-healing', {
        alertId: alert.id,
        error: { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined },
      });
    }
  }

  /**
   * Find applicable healing rules for an alert
   */
  private findApplicableHealingRules(alert: MonitoringAlert): AutoHealingRule[] {
    return Array.from(this.autoHealingRules.values())
      .filter(rule => rule.enabled)
      .filter(rule => this.isRuleApplicable(rule, alert));
  }

  /**
   * Check if healing rule is applicable to alert
   */
  private isRuleApplicable(rule: AutoHealingRule, alert: MonitoringAlert): boolean {
    return rule.triggerConditions.some(condition => 
      (alert.title && typeof alert.title === 'string' ? alert.title.toLowerCase() : '').includes((condition && typeof condition === 'string' ? condition.toLowerCase() : '')) ||
        (alert.description && typeof alert.description === 'string' ? alert.description.toLowerCase() : '').includes((condition && typeof condition === 'string' ? condition.toLowerCase() : ''))
    );
  }

  /**
   * Check if healing can be attempted
   */
  private canAttemptHealing(rule: AutoHealingRule): boolean {
    const attempts = this.healingAttempts.get(rule.id) || 0;
    const lastAttempt = this.lastHealingAttempt.get(rule.id) || 0;
    const now = Date.now();
    
    return attempts < rule.maxAttempts && 
           (now - lastAttempt) > rule.cooldownPeriod;
  }

  /**
   * Execute healing rule
   */
  private async executeHealingRule(rule: AutoHealingRule, alert: MonitoringAlert): Promise<void> {
    this.logger.info('Executing auto-healing rule', { 
      ruleId: rule.id, 
      ruleName: rule.name, 
      alertId: alert.id 
    });
    
    const attempts = this.healingAttempts.get(rule.id) || 0;
    this.healingAttempts.set(rule.id, attempts + 1);
    this.lastHealingAttempt.set(rule.id, Date.now());
    
    try {
      for (const action of rule.actions) {
        await this.executeHealingAction(action, alert);
      }
      
      // Update success rate
      rule.successRate = (rule.successRate + 1) / 2; // Simple moving average
      
      this.emit('autoHealingExecuted', { rule, alert, success: true });
    } catch (error) {
      this.logger.error('Auto-healing action failed', {
        ruleId: rule.id,
        error: { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined }
      });
      
      this.emit('autoHealingExecuted', { rule, alert, success: false, error });
    }
  }

  /**
   * Execute healing action
   */
  private async executeHealingAction(action: any, alert: MonitoringAlert): Promise<void> {
    switch (action.type) {
      case 'restart':
        await this.executeRestartAction(action.parameters);
        break;
      case 'scale':
        await this.executeScaleAction(action.parameters);
        break;
      case 'optimize':
        await this.executeOptimizeAction(action.parameters);
        break;
      case 'cleanup':
        await this.executeCleanupAction(action.parameters);
        break;
      case 'notify':
        await this.executeNotifyAction(action.parameters, alert);
        break;
      default:
        this.logger.warn('Unknown healing action type', { actionType: action.type });
    }
  }

  /**
   * Execute restart action
   */
  private async executeRestartAction(parameters: any): Promise<void> {
    this.logger.info('Executing restart action', { parameters });
    // Implementation would restart specific services/components
  }

  /**
   * Execute scale action
   */
  private async executeScaleAction(parameters: any): Promise<void> {
    this.logger.info('Executing scale action', { parameters });
    // Implementation would scale resources up/down
  }

  /**
   * Execute optimize action
   */
  private async executeOptimizeAction(parameters: any): Promise<void> {
    this.logger.info('Executing optimize action', { parameters });
    // Implementation would optimize system performance
  }

  /**
   * Execute cleanup action
   */
  private async executeCleanupAction(parameters: any): Promise<void> {
    this.logger.info('Executing cleanup action', { parameters });
    // Implementation would clean up resources, logs, etc.
  }

  /**
   * Execute notify action
   */
  private async executeNotifyAction(parameters: any, alert: MonitoringAlert): Promise<void> {
    this.logger.info('Executing notify action', { parameters, alertId: alert.id });
    await this.sendNotification(alert, parameters.channels);
  }

  /**
   * Send notification
   */
  private async sendNotification(alert: MonitoringAlert, channels?: string[]): Promise<void> {
    const targetChannels = channels || this.config.notificationChannels;
    
    for (const channel of targetChannels) {
      try {
        await this.sendToChannel(channel, alert);
      } catch (error) {
        this.logger.error('Failed to send notification', { 
          channel,
          alertId: alert.id,
          error: { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined }
        });
      }
    }
  }

  /**
   * Send to specific notification channel
   */
  private async sendToChannel(channel: string, alert: MonitoringAlert): Promise<void> {
    switch (channel) {
      case 'console':
        console.log(`[ALERT] ${alert.severity.toUpperCase()}: ${alert.title}`);
        break;
      case 'log':
        this.logger.warn('Alert notification', {
          alertId: alert.id,
          title: alert.title,
          severity: alert.severity,
          description: alert.description
        });
        break;
      default:
        this.logger.warn('Unknown notification channel', { channel });
    }
  }

  /**
   * Calculate system health score
   */
  private calculateSystemHealth(): number {
    const activeAlerts = this.getActiveAlerts();
    const criticalAlerts = activeAlerts.filter(alert => alert.severity === 'critical').length;
    const warningAlerts = activeAlerts.filter(alert => alert.severity === 'medium').length;
    
    // Simple health calculation
    let health = 100;
    health -= criticalAlerts * 20;
    health -= warningAlerts * 10;
    
    return Math.max(0, health);
  }

  /**
   * Initialize default auto-healing rules
   */
  private initializeAutoHealingRules(): void {
    const defaultRules: AutoHealingRule[] = [
      {
        id: 'memory-cleanup',
        name: 'Memory Cleanup',
        description: 'Clean up memory when usage is high',
        triggerConditions: ['memory_usage', 'memory threshold'],
        actions: [
          {
            type: 'cleanup',
            parameters: { target: 'memory' },
            timeout: 30000
          }
        ],
        enabled: true,
        maxAttempts: 3,
        cooldownPeriod: 300000, // 5 minutes
        successRate: 0.8
      },
      {
        id: 'performance-optimization',
        name: 'Performance Optimization',
        description: 'Optimize performance when response time is high',
        triggerConditions: ['response_time', 'performance'],
        actions: [
          {
            type: 'optimize',
            parameters: { target: 'performance' },
            timeout: 60000
          }
        ],
        enabled: true,
        maxAttempts: 2,
        cooldownPeriod: 600000, // 10 minutes
        successRate: 0.7
      }
    ];
    
    defaultRules.forEach(rule => this.autoHealingRules.set(rule.id, rule));
  }

  /**
   * Generate unique alert ID
   */
  private generateAlertId(): string {
    return `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Clean old data
   */
  private cleanOldData(): void {
    const cutoff = Date.now() - this.config.dataRetentionPeriod;
    
    // Clean old alerts
    for (const [id, alert] of this.alerts.entries()) {
      if (new Date(alert.timestamp).getTime() < cutoff && alert.resolved) {
        this.alerts.delete(id);
      }
    }
    
    // Clean old healing attempts
    for (const [ruleId, lastAttempt] of this.lastHealingAttempt.entries()) {
      if (lastAttempt < cutoff) {
        this.healingAttempts.delete(ruleId);
        this.lastHealingAttempt.delete(ruleId);
      }
    }
  }

  /**
   * Ensure data directory exists
   */
  private ensureDataDirectory(): void {
    try {
      if (!fs.existsSync(this.dataDir)) {
        fs.mkdirSync(this.dataDir, { recursive: true });
      }
    } catch (error) {
      this.logger.error('Failed to create data directory', {
        dataDir: this.dataDir,
        error: { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined }
      });
    }
  }

  /**
   * Persist data to disk
   */
  private async persistData(): Promise<void> {
    try {
      const data = {
        alerts: Array.from(this.alerts.entries()),
        autoHealingRules: Array.from(this.autoHealingRules.entries()),
        healingAttempts: Array.from(this.healingAttempts.entries()),
        lastHealingAttempt: Array.from(this.lastHealingAttempt.entries()),
        timestamp: new Date().toISOString()
      };
      
      const filePath = path.join(this.dataDir, 'monitoring-data.json');
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    } catch (error) {
      this.logger.error('Failed to persist monitoring data', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
    }
  }

  /**
   * Load persisted data from disk
   */
  private loadPersistedData(): void {
    try {
      const filePath = path.join(this.dataDir, 'monitoring-data.json');
      
      if (fs.existsSync(filePath)) {
        const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        
        this.alerts = new Map(data.alerts || []);
        this.autoHealingRules = new Map(data.autoHealingRules || []);
        this.healingAttempts = new Map(data.healingAttempts || []);
        this.lastHealingAttempt = new Map(data.lastHealingAttempt || []);
        
        this.logger.info('Loaded persisted monitoring data', {
          alerts: this.alerts.size,
          rules: this.autoHealingRules.size
        });
      }
    } catch (error) {
      this.logger.error('Failed to load persisted data', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
    }
  }
}

// Global instance
export const globalRealTimeMonitoring = new RealTimeMonitoringSystem();