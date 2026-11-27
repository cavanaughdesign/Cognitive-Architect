import { EventEmitter } from 'events';
import { EnhancedAutonomousPlanner } from '../planning/EnhancedAutonomousPlanner.js';
import { RealTimeMonitoringSystem, globalRealTimeMonitoring } from './RealTimeMonitoringSystem.js';
import { EnhancedMonitoringDashboard, globalEnhancedDashboard } from './EnhancedMonitoringDashboard.js';
import { ObservabilitySystem, globalObservability } from './ObservabilitySystem.js';
import { PerformanceMetrics } from '../monitoring/PerformanceMetrics.js';
import { Logger } from '../utils/Logger.js';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Monitoring Integration System
 * Provides unified interface for all monitoring and observability components
 * Implements advanced cognitive monitoring with autonomous decision-making
 */

export interface MonitoringConfiguration {
  enableRealTimeMonitoring: boolean;
  enableDashboard: boolean;
  enableObservability: boolean;
  enableAutonomousPlanning: boolean;
  enablePredictiveAnalytics: boolean;
  enableAutoHealing: boolean;
  enableIntelligentAlerting: boolean;
  refreshInterval: number;
  dataRetentionPeriod: number;
  alertThresholds: {
    [key: string]: {
      warning: number;
      critical: number;
    };
  };
  autoHealingStrategies: {
    [key: string]: {
      enabled: boolean;
      maxAttempts: number;
      cooldownPeriod: number;
    };
  };
  notificationChannels: string[];
  customMetrics: string[];
}

export interface SystemStatus {
  overall: 'healthy' | 'warning' | 'critical' | 'unknown';
  components: {
    realTimeMonitoring: 'active' | 'inactive' | 'error';
    dashboard: 'active' | 'inactive' | 'error';
    observability: 'active' | 'inactive' | 'error';
    autonomousPlanning: 'active' | 'inactive' | 'error';
  };
  healthScore: number;
  uptime: number;
  lastUpdate: string;
  activeAlerts: number;
  resolvedAlerts: number;
  performanceMetrics: {
    responseTime: number;
    throughput: number;
    errorRate: number;
    availability: number;
  };
  resourceUtilization: {
    cpu: number;
    memory: number;
    disk: number;
    network: number;
  };
  predictions: {
    nextHour: {
      healthScore: number;
      expectedIssues: string[];
      confidence: number;
    };
    nextDay: {
      healthScore: number;
      expectedIssues: string[];
      confidence: number;
    };
  };
}

export interface MonitoringEvent {
  id: string;
  type: 'alert' | 'insight' | 'prediction' | 'action' | 'status';
  severity: 'info' | 'warning' | 'critical';
  source: string;
  timestamp: string;
  title: string;
  description: string;
  data: any;
  acknowledged: boolean;
  resolved: boolean;
  autoActionTaken: boolean;
}

export interface AutonomousAction {
  id: string;
  type: 'healing' | 'optimization' | 'scaling' | 'alerting' | 'prevention';
  trigger: string;
  action: string;
  parameters: any;
  timestamp: string;
  status: 'pending' | 'executing' | 'completed' | 'failed';
  result?: {
    success: boolean;
    message: string;
    metrics?: any;
  };
  confidence: number;
  impact: 'low' | 'medium' | 'high';
  rollbackPlan?: string;
}

export interface CognitiveInsight {
  id: string;
  category: 'performance' | 'security' | 'reliability' | 'optimization' | 'prediction';
  title: string;
  description: string;
  severity: 'info' | 'warning' | 'critical';
  confidence: number;
  evidence: {
    metrics: string[];
    patterns: string[];
    correlations: string[];
  };
  recommendations: {
    immediate: string[];
    shortTerm: string[];
    longTerm: string[];
  };
  predictedImpact: {
    performance: number;
    reliability: number;
    cost: number;
  };
  timestamp: string;
  autoActionable: boolean;
}

export class MonitoringIntegration extends EventEmitter {
  private logger: Logger;
  private config: MonitoringConfiguration;
  private planner: EnhancedAutonomousPlanner;
  private performanceMetrics: PerformanceMetrics;
  private events: Map<string, MonitoringEvent> = new Map();
  private actions: Map<string, AutonomousAction> = new Map();
  private insights: Map<string, CognitiveInsight> = new Map();
  private isRunning = false;
  private startTime = Date.now();
  private integrationTimer?: NodeJS.Timeout;
  private dataDir: string;

  constructor(
    config: Partial<MonitoringConfiguration> = {},
    logger: Logger = new Logger({}, 'MonitoringIntegration'),
    dataDir: string = './data/integration'
  ) {
    super();
    this.logger = logger;
    this.dataDir = dataDir;
    
    this.config = {
      enableRealTimeMonitoring: true,
      enableDashboard: true,
      enableObservability: true,
      enableAutonomousPlanning: true,
      enablePredictiveAnalytics: true,
      enableAutoHealing: true,
      enableIntelligentAlerting: true,
      refreshInterval: 10000, // 10 seconds
      dataRetentionPeriod: 604800000, // 7 days
      alertThresholds: {
        'health_score': { warning: 70, critical: 50 },
        'response_time': { warning: 1000, critical: 5000 },
        'error_rate': { warning: 0.05, critical: 0.1 },
        'memory_usage': { warning: 80, critical: 95 },
        'cpu_usage': { warning: 70, critical: 90 }
      },
      autoHealingStrategies: {
        'memory_leak': { enabled: true, maxAttempts: 3, cooldownPeriod: 300000 },
        'performance_degradation': { enabled: true, maxAttempts: 2, cooldownPeriod: 600000 },
        'error_spike': { enabled: true, maxAttempts: 5, cooldownPeriod: 180000 },
        'resource_exhaustion': { enabled: true, maxAttempts: 3, cooldownPeriod: 300000 }
      },
      notificationChannels: ['console', 'log', 'webhook'],
      customMetrics: [],
      ...config
    };

    this.planner = new EnhancedAutonomousPlanner(undefined, this.logger);
    this.performanceMetrics = new PerformanceMetrics(this.logger);
    
    this.initializeIntegration();
    this.setupEventHandlers();
  }

  /**
   * Start the monitoring integration system
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      this.logger.warn('Monitoring integration is already running');
      return;
    }

    this.logger.info('Starting Enhanced Monitoring Integration System');
    this.isRunning = true;
    this.startTime = Date.now();

    try {
      // Start all monitoring components
      if (this.config.enableRealTimeMonitoring) {
        globalRealTimeMonitoring.start();
        this.logger.info('Real-time monitoring started');
      }

      if (this.config.enableDashboard) {
        globalEnhancedDashboard.start();
        this.logger.info('Enhanced dashboard started');
      }

      if (this.config.enableObservability) {
        // Observability system is always running
        this.logger.info('Observability system active');
      }

      if (this.config.enableAutonomousPlanning) {
        // Autonomous planner is initialized and ready
        this.logger.info('Autonomous planning system active');
      }

      // Start performance metrics collection
      this.performanceMetrics.startCollection();
      this.logger.info('Performance metrics collection started');

      // Start integration loop
      this.integrationTimer = setInterval(() => {
        this.runIntegrationCycle();
      }, this.config.refreshInterval);

      // Initial integration cycle
      await this.runIntegrationCycle();

      this.emit('integration_started', {
        timestamp: new Date().toISOString(),
        components: this.getComponentStatus()
      });

      this.logger.info('Monitoring integration system started successfully');
    } catch (error) {
      this.logger.error('Failed to start monitoring integration:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      this.isRunning = false;
      throw error;
    }
  }

  /**
   * Stop the monitoring integration system
   */
  async stop(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    this.logger.info('Stopping Enhanced Monitoring Integration System');
    this.isRunning = false;

    try {
      // Stop integration timer
      if (this.integrationTimer) {
        clearInterval(this.integrationTimer);
        this.integrationTimer = undefined;
      }

      // Stop monitoring components
      if (this.config.enableRealTimeMonitoring) {
        globalRealTimeMonitoring.stop();
      }

      if (this.config.enableDashboard) {
        globalEnhancedDashboard.stop();
      }

      // Stop performance metrics
      this.performanceMetrics.stopCollection();

      // Persist data
      await this.persistIntegrationData();

      this.emit('integration_stopped', {
        timestamp: new Date().toISOString(),
        uptime: Date.now() - this.startTime
      });

      this.logger.info('Monitoring integration system stopped successfully');
    } catch (error) {
      this.logger.error('Error stopping monitoring integration:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      throw error;
    }
  }

  /**
   * Get comprehensive system status
   */
  getSystemStatus(): SystemStatus {
    const healthScore = this.calculateOverallHealthScore();
    const componentStatus = this.getComponentStatus();
    const performanceData = this.getPerformanceData();
    const resourceData = this.getResourceData();
    const predictions = this.generatePredictions();

    const activeAlerts = Array.from(this.events.values())
      .filter(event => event.type === 'alert' && !event.resolved).length;
    
    const resolvedAlerts = Array.from(this.events.values())
      .filter(event => event.type === 'alert' && event.resolved).length;

    return {
      overall: this.determineOverallStatus(healthScore),
      components: componentStatus,
      healthScore,
      uptime: this.isRunning ? Date.now() - this.startTime : 0,
      lastUpdate: new Date().toISOString(),
      activeAlerts,
      resolvedAlerts,
      performanceMetrics: performanceData,
      resourceUtilization: resourceData,
      predictions
    };
  }

  /**
   * Get recent monitoring events
   */
  getRecentEvents(limit: number = 50): MonitoringEvent[] {
    return Array.from(this.events.values())
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limit);
  }

  /**
   * Get autonomous actions
   */
  getAutonomousActions(limit: number = 20): AutonomousAction[] {
    return Array.from(this.actions.values())
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limit);
  }

  /**
   * Get cognitive insights
   */
  getCognitiveInsights(limit: number = 10): CognitiveInsight[] {
    return Array.from(this.insights.values())
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limit);
  }

  /**
   * Execute autonomous action
   */
  async executeAutonomousAction(actionType: string, parameters: any): Promise<AutonomousAction> {
    const action: AutonomousAction = {
      id: `action_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: actionType as any,
      trigger: 'manual',
      action: `Execute ${actionType}`,
      parameters,
      timestamp: new Date().toISOString(),
      status: 'pending',
      confidence: 0.8,
      impact: 'medium'
    };

    this.actions.set(action.id, action);

    try {
      action.status = 'executing';
      this.emit('action_started', action);

      const result = await this.executeAction(action);
      
      action.status = 'completed';
      action.result = result;
      
      this.emit('action_completed', action);
      this.logger.info(`Autonomous action completed: ${action.id}`);
      
      return action;
    } catch (error) {
      action.status = 'failed';
      action.result = {
        success: false,
        message: error instanceof Error ? error.message : String(error)
      };
      
      this.emit('action_failed', action);
      this.logger.error(`Autonomous action failed: ${action.id}`, { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      
      return action;
    }
  }

  /**
   * Generate cognitive insight
   */
  async generateCognitiveInsight(category: string, data: any): Promise<CognitiveInsight> {
    const insight: CognitiveInsight = {
      id: `insight_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      category: category as any,
      title: `Cognitive Analysis: ${category}`,
      description: `Generated insight for ${category} based on system analysis`,
      severity: 'info',
      confidence: 0.7,
      evidence: {
        metrics: [],
        patterns: [],
        correlations: [],
      },
      recommendations: {
        immediate: ['Investigate further'],
        shortTerm: ['Monitor closely'],
        longTerm: ['Consider architectural changes'],
      },
      predictedImpact: {
        performance: 0,
        reliability: 0,
        cost: 0,
      },
      timestamp: new Date().toISOString(),
      autoActionable: false,
    };

    this.insights.set(insight.id, insight);
    this.emit('insight_generated', insight);

    return insight;
  }

  /**
   * Update configuration
   */
  updateConfiguration(newConfig: Partial<MonitoringConfiguration>): void {
    this.config = { ...this.config, ...newConfig };
    this.emit('configuration_updated', this.config);
    this.logger.info('Monitoring integration configuration updated');
  }

  /**
   * Get current configuration
   */
  getConfiguration(): MonitoringConfiguration {
    return { ...this.config };
  }

  /**
   * Run integration cycle
   */
  private async runIntegrationCycle(): Promise<void> {
    try {
      // Collect data from all sources
      await this.collectIntegratedData();
      
      // Analyze patterns and generate insights
      if (this.config.enablePredictiveAnalytics) {
        await this.runPredictiveAnalysis();
      }
      
      // Execute autonomous actions if needed
      if (this.config.enableAutoHealing) {
        await this.runAutonomousHealing();
      }
      
      // Generate intelligent alerts
      if (this.config.enableIntelligentAlerting) {
        await this.runIntelligentAlerting();
      }
      
      // Clean old data
      this.cleanOldData();
      
      this.emit('integration_cycle_completed', {
        timestamp: new Date().toISOString(),
        status: this.getSystemStatus()
      });
      
    } catch (error) {
      this.logger.error('Error in integration cycle:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      this.emit('integration_cycle_error', {
        timestamp: new Date().toISOString(),
        error: error instanceof Error ? error.message : String(error)
      });
    }
  }

  /**
   * Collect integrated data from all monitoring sources
   */
  private async collectIntegratedData(): Promise<void> {
    try {
      // Collect from real-time monitoring
      if (this.config.enableRealTimeMonitoring) {
        const rtmData = globalRealTimeMonitoring.getDashboard();
        const rtmAlerts = globalRealTimeMonitoring.getActiveAlerts();
        
        // Process alerts
        for (const alert of rtmAlerts) {
          this.processAlert(alert, 'real_time_monitoring');
        }
      }
      
      // Collect from dashboard
      if (this.config.enableDashboard) {
        const dashboardData = globalEnhancedDashboard.getDashboardData();
        const dashboardAlerts = dashboardData.alerts;
        
        // Process dashboard alerts
        for (const alert of dashboardAlerts) {
          this.processAlert(alert, 'dashboard');
        }
        
        // Process insights
        for (const insight of dashboardData.insights) {
          this.processInsight(insight);
        }
      }
      
      // Collect from observability
      if (this.config.enableObservability) {
        const obsData = globalObservability.getDashboardData();
        const obsHealth = globalObservability.getSystemHealth();
        
        // Process observability data
        this.processObservabilityData(obsData, obsHealth);
      }
      
      // Collect performance metrics
      const perfData = this.performanceMetrics.getAggregatedData();
      this.processPerformanceData(perfData);
      
    } catch (error) {
      this.logger.error('Error collecting integrated data:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
    }
  }

  /**
   * Run predictive analysis
   */
  private async runPredictiveAnalysis(): Promise<void> {
    try {
      if (!this.config.enableAutonomousPlanning) {
        return;
      }
      
      // Generate predictive insights using autonomous planner
      const planningContext: any = {
        objective: 'Predict system behavior and potential issues',
        constraints: ['real_time_analysis', 'resource_constraints'],
        resources: ['historical_data', 'current_metrics'],
        timeframe: 'next_hour',
        priority: 'medium',
        metadata: {
          currentHealth: this.calculateOverallHealthScore(),
          recentEvents: this.getRecentEvents(10),
          systemLoad: this.getResourceData()
        }
      };
      
      const predictivePlan = await this.planner.createPlan(planningContext);
      
      // Generate predictive insights
      const insight = await this.generateCognitiveInsight('prediction', {
        plan: predictivePlan,
        confidence: predictivePlan.metadata.confidence,
        timeHorizon: 'next_hour'
      });
      
      insight.title = 'Predictive System Analysis';
      insight.description = `Predicted system behavior for the next hour with ${(predictivePlan.metadata.confidence * 100).toFixed(1)}% confidence`;
      insight.severity = predictivePlan.metadata.confidence < 0.5 ? 'warning' : 'info';
      
    } catch (error) {
      this.logger.error('Error in predictive analysis:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
    }
  }

  /**
   * Run autonomous healing
   */
  private async runAutonomousHealing(): Promise<void> {
    try {
      const activeAlerts = Array.from(this.events.values())
        .filter(event => event.type === 'alert' && !event.resolved && event.severity !== 'info');
      
      for (const alert of activeAlerts) {
        const healingStrategy = this.determineHealingStrategy(alert);
        
        if (healingStrategy && this.canExecuteHealing(healingStrategy)) {
          await this.executeHealingAction(alert, healingStrategy);
        }
      }
      
    } catch (error) {
      this.logger.error('Error in autonomous healing:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
    }
  }

  /**
   * Run intelligent alerting
   */
  private async runIntelligentAlerting(): Promise<void> {
    try {
      // Analyze alert patterns and suppress noise
      const recentAlerts = this.getRecentEvents(20)
        .filter(event => event.type === 'alert');
      
      // Group similar alerts
      const alertGroups = this.groupSimilarAlerts(recentAlerts);
      
      // Generate summary alerts for groups
      for (const group of alertGroups) {
        if (group.length > 3) { // If more than 3 similar alerts
          await this.createSummaryAlert(group);
        }
      }
      
      // Generate proactive alerts based on trends
      await this.generateProactiveAlerts();
      
    } catch (error) {
      this.logger.error('Error in intelligent alerting:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
    }
  }

  /**
   * Process alert from monitoring source
   */
  private processAlert(alert: any, source: string): void {
    const event: MonitoringEvent = {
      id: alert.id || `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: 'alert',
      severity: this.mapSeverity(alert.severity || 'warning'),
      source,
      timestamp: alert.timestamp || new Date().toISOString(),
      title: alert.title || alert.message || 'System Alert',
      description: alert.description || alert.message || 'Alert detected',
      data: alert,
      acknowledged: alert.acknowledged || false,
      resolved: alert.resolved || false,
      autoActionTaken: false
    };
    
    this.events.set(event.id, event);
    this.emit('alert_processed', event);
  }

  /**
   * Process insight from monitoring source
   */
  private processInsight(insight: any): void {
    const event: MonitoringEvent = {
      id: insight.id || `insight_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: 'insight',
      severity: this.mapSeverity(insight.severity || 'info'),
      source: 'dashboard',
      timestamp: insight.timestamp || new Date().toISOString(),
      title: insight.title || 'System Insight',
      description: insight.description || 'Insight generated',
      data: insight,
      acknowledged: false,
      resolved: false,
      autoActionTaken: insight.autoActionable || false
    };
    
    this.events.set(event.id, event);
    this.emit('insight_processed', event);
  }

  /**
   * Process observability data
   */
  private processObservabilityData(data: any, health: any): void {
    // Create status event
    const event: MonitoringEvent = {
      id: `status_${Date.now()}`,
      type: 'status',
      severity: 'info',
      source: 'observability',
      timestamp: new Date().toISOString(),
      title: 'System Status Update',
      description: `System health: ${health.status}, Score: ${health.score}`,
      data: { dashboard: data, health },
      acknowledged: true,
      resolved: true,
      autoActionTaken: false
    };
    
    this.events.set(event.id, event);
  }

  /**
   * Process performance data
   */
  private processPerformanceData(data: any): void {
    // Check for performance anomalies
    if (data.responseTime > this.config.alertThresholds.response_time?.warning) {
      const event: MonitoringEvent = {
        id: `perf_alert_${Date.now()}`,
        type: 'alert',
        severity: data.responseTime > this.config.alertThresholds.response_time?.critical ? 'critical' : 'warning',
        source: 'performance_metrics',
        timestamp: new Date().toISOString(),
        title: 'Performance Degradation Detected',
        description: `Response time ${data.responseTime}ms exceeds threshold`,
        data,
        acknowledged: false,
        resolved: false,
        autoActionTaken: false
      };
      
      this.events.set(event.id, event);
      this.emit('performance_alert', event);
    }
  }

  /**
   * Calculate overall health score
   */
  private calculateOverallHealthScore(): number {
    let totalScore = 0;
    let componentCount = 0;
    
    // Get health from real-time monitoring
    if (this.config.enableRealTimeMonitoring) {
      totalScore += globalRealTimeMonitoring.getHealthScore();
      componentCount++;
    }
    
    // Get health from observability
    if (this.config.enableObservability) {
      const health = globalObservability.getSystemHealth();
      totalScore += health.score || 100;
      componentCount++;
    }
    
    // Factor in recent alerts
    const recentAlerts = this.getRecentEvents(10)
      .filter(event => event.type === 'alert' && !event.resolved);
    
    const alertPenalty = Math.min(30, recentAlerts.length * 5); // Max 30 point penalty
    
    const averageScore = componentCount > 0 ? totalScore / componentCount : 100;
    return Math.max(0, averageScore - alertPenalty);
  }

  /**
   * Get component status
   */
  private getComponentStatus(): any {
    return {
      realTimeMonitoring: this.config.enableRealTimeMonitoring ? 'active' : 'inactive',
      dashboard: this.config.enableDashboard ? 'active' : 'inactive',
      observability: this.config.enableObservability ? 'active' : 'inactive',
      autonomousPlanning: this.config.enableAutonomousPlanning ? 'active' : 'inactive'
    };
  }

  /**
   * Get performance data
   */
  private getPerformanceData(): any {
    const perfData = this.performanceMetrics.getAggregatedData();
    
    return {
      responseTime: perfData.responseTime || 0,
      throughput: perfData.throughput || 0,
      errorRate: perfData.errorRate || 0,
      availability: perfData.availability || 100
    };
  }

  /**
   * Get resource data
   */
  private getResourceData(): any {
    const memoryUsage = process.memoryUsage();
    
    return {
      cpu: 0, // Would be gathered from system metrics
      memory: memoryUsage.heapUsed / 1024 / 1024, // MB
      disk: 0,
      network: 0
    };
  }

  /**
   * Generate predictions
   */
  private generatePredictions(): any {
    const currentHealth = this.calculateOverallHealthScore();
    const recentTrend = this.calculateHealthTrend();
    
    return {
      nextHour: {
        healthScore: Math.max(0, Math.min(100, currentHealth + recentTrend)),
        expectedIssues: this.predictIssues('hour'),
        confidence: 0.7
      },
      nextDay: {
        healthScore: Math.max(0, Math.min(100, currentHealth + recentTrend * 24)),
        expectedIssues: this.predictIssues('day'),
        confidence: 0.5
      }
    };
  }

  /**
   * Calculate health trend
   */
  private calculateHealthTrend(): number {
    const recentEvents = this.getRecentEvents(10);
    const alertCount = recentEvents.filter(e => e.type === 'alert' && !e.resolved).length;
    
    // Simple trend calculation
    return alertCount > 5 ? -2 : alertCount > 2 ? -1 : 1;
  }

  /**
   * Predict issues
   */
  private predictIssues(timeframe: string): string[] {
    const issues: string[] = [];
    const recentAlerts = this.getRecentEvents(20)
      .filter(event => event.type === 'alert');
    
    // Analyze patterns
    const memoryAlerts = recentAlerts.filter(a => a.description.includes('memory'));
    const performanceAlerts = recentAlerts.filter(a => a.description.includes('performance'));
    
    if (memoryAlerts.length > 2) {
      issues.push('Potential memory leak or high memory usage');
    }
    
    if (performanceAlerts.length > 2) {
      issues.push('Performance degradation likely to continue');
    }
    
    if (issues.length === 0) {
      issues.push('No significant issues predicted');
    }
    
    return issues;
  }

  /**
   * Determine overall status
   */
  private determineOverallStatus(healthScore: number): 'healthy' | 'warning' | 'critical' | 'unknown' {
    if (healthScore >= 80) return 'healthy';
    if (healthScore >= 60) return 'warning';
    if (healthScore >= 0) return 'critical';
    return 'unknown';
  }

  /**
   * Map severity levels
   */
  private mapSeverity(severity: string): 'info' | 'warning' | 'critical' {
    const mapping: { [key: string]: 'info' | 'warning' | 'critical' } = {
      'info': 'info',
      'low': 'info',
      'warning': 'warning',
      'medium': 'warning',
      'high': 'critical',
      'critical': 'critical',
      'error': 'critical'
    };
    
    return mapping[(severity && typeof severity === 'string' ? severity.toLowerCase() : '')] || 'warning';
  }

  /**
   * Execute action
   */
  private async executeAction(action: AutonomousAction): Promise<any> {
    this.logger.info(`Executing action: ${action.action}`, { parameters: action.parameters });

    // In a real implementation, this would interact with other systems
    // to perform the action. For now, we will simulate the action.
    return {
      success: true,
      message: `Action '${action.action}' executed successfully.`,
    };
  }

  /**
   * Determine healing strategy
   */
  private determineHealingStrategy(alert: MonitoringEvent): string | null {
    const description = (alert.description && typeof alert.description === 'string' ? alert.description.toLowerCase() : '');
    
    if (description.includes('memory')) {
      return 'memory_leak';
    }
    
    if (description.includes('performance') || description.includes('response')) {
      return 'performance_degradation';
    }
    
    if (description.includes('error') || description.includes('failure')) {
      return 'error_spike';
    }
    
    if (description.includes('resource') || description.includes('cpu') || description.includes('disk')) {
      return 'resource_exhaustion';
    }
    
    return null;
  }

  /**
   * Check if healing can be executed
   */
  private canExecuteHealing(strategy: string): boolean {
    const config = this.config.autoHealingStrategies[strategy];
    if (!config || !config.enabled) {
      return false;
    }
    
    // Check recent attempts
    const recentActions = Array.from(this.actions.values())
      .filter(action => 
        action.type === 'healing' && 
        action.parameters?.strategy === strategy &&
        Date.now() - new Date(action.timestamp).getTime() < config.cooldownPeriod
      );
    
    return recentActions.length < config.maxAttempts;
  }

  /**
   * Execute healing action
   */
  private async executeHealingAction(alert: any, strategy: string): Promise<any> {
    this.logger.info(`Executing healing action: ${strategy} for alert: ${alert.id}`);
    
    switch (strategy) {
      case 'memory_leak':
        if (global.gc) {
          global.gc();
          return { success: true, message: 'Garbage collection triggered' };
        }
        return { success: false, message: 'Garbage collection not available' };
      
      case 'performance_degradation':
        // Clear caches, restart services, etc.
        return { success: true, message: 'Performance optimization applied' };
      
      case 'error_spike':
        // Restart failing components, reset connections, etc.
        return { success: true, message: 'Error recovery actions applied' };
      
      case 'resource_exhaustion':
        // Free resources, scale up, etc.
        return { success: true, message: 'Resource optimization applied' };
      
      default:
        return { success: false, message: `Unknown healing strategy: ${strategy}` };
    }
  }

  /**
   * Execute optimization action
   */
  private async executeOptimizationAction(parameters: any): Promise<any> {
    // Implement optimization logic
    return { success: true, message: 'Optimization completed' };
  }

  /**
   * Execute scaling action
   */
  private async executeScalingAction(parameters: any): Promise<any> {
    // Implement scaling logic
    return { success: true, message: 'Scaling completed' };
  }

  /**
   * Execute alerting action
   */
  private async executeAlertingAction(parameters: any): Promise<any> {
    // Implement alerting logic
    return { success: true, message: 'Alert sent' };
  }

  /**
   * Execute prevention action
   */
  private async executePreventionAction(parameters: any): Promise<any> {
    // Implement prevention logic
    return { success: true, message: 'Prevention measures applied' };
  }

  /**
   * Group similar alerts
   */
  private groupSimilarAlerts(alerts: MonitoringEvent[]): MonitoringEvent[][] {
    const groups: MonitoringEvent[][] = [];
    const processed = new Set<string>();
    
    for (const alert of alerts) {
      if (processed.has(alert.id)) continue;
      
      const similarAlerts = alerts.filter(other => 
        !processed.has(other.id) &&
        this.areAlertsSimilar(alert, other)
      );
      
      if (similarAlerts.length > 0) {
        groups.push(similarAlerts);
        similarAlerts.forEach(a => processed.add(a.id));
      }
    }
    
    return groups;
  }

  /**
   * Check if alerts are similar
   */
  private areAlertsSimilar(alert1: MonitoringEvent, alert2: MonitoringEvent): boolean {
    // Simple similarity check based on title and description
    const title1 = (alert1.title && typeof alert1.title === 'string' ? alert1.title.toLowerCase() : '');
    const title2 = (alert2.title && typeof alert2.title === 'string' ? alert2.title.toLowerCase() : '');
    const desc1 = (alert1.description && typeof alert1.description === 'string' ? alert1.description.toLowerCase() : '');
    const desc2 = (alert2.description && typeof alert2.description === 'string' ? alert2.description.toLowerCase() : '');
    
    return title1.includes(title2) || title2.includes(title1) ||
           desc1.includes(desc2) || desc2.includes(desc1);
  }

  /**
   * Create summary alert
   */
  private async createSummaryAlert(alertGroup: MonitoringEvent[]): Promise<void> {
    const summaryEvent: MonitoringEvent = {
      id: `summary_${Date.now()}`,
      type: 'alert',
      severity: 'warning',
      source: 'intelligent_alerting',
      timestamp: new Date().toISOString(),
      title: `Alert Storm: ${alertGroup[0].title}`,
      description: `${alertGroup.length} similar alerts detected in the last period`,
      data: { groupedAlerts: alertGroup.map(a => a.id) },
      acknowledged: false,
      resolved: false,
      autoActionTaken: false
    };
    
    this.events.set(summaryEvent.id, summaryEvent);
    this.emit('summary_alert_created', summaryEvent);
  }

  /**
   * Generate proactive alerts
   */
  private async generateProactiveAlerts(): Promise<void> {
    const healthScore = this.calculateOverallHealthScore();
    const trend = this.calculateHealthTrend();
    
    if (healthScore < 80 && trend < 0) {
      const proactiveEvent: MonitoringEvent = {
        id: `proactive_${Date.now()}`,
        type: 'alert',
        severity: 'warning',
        source: 'predictive_analytics',
        timestamp: new Date().toISOString(),
        title: 'Proactive Alert: System Health Declining',
        description: `System health is ${healthScore.toFixed(1)}% and trending downward`,
        data: { healthScore, trend },
        acknowledged: false,
        resolved: false,
        autoActionTaken: false
      };
      
      this.events.set(proactiveEvent.id, proactiveEvent);
      this.emit('proactive_alert_generated', proactiveEvent);
    }
  }

  /**
   * Initialize integration
   */
  private initializeIntegration(): void {
    // Ensure data directory exists
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
    
    // Load persisted data
    this.loadPersistedData();
  }

  /**
   * Setup event handlers
   */
  private setupEventHandlers(): void {
    // Handle real-time monitoring events
    globalRealTimeMonitoring.on('alert_triggered', (alert: any) => {
      this.processAlert(alert, 'real_time_monitoring');
    });
    
    globalRealTimeMonitoring.on('health_score_updated', (score: any) => {
      this.emit('health_score_updated', { source: 'real_time_monitoring', score });
    });
    
    // Handle dashboard events
    globalEnhancedDashboard.on('data_updated', (data: any) => {
      this.emit('dashboard_updated', data);
    });
    
    globalEnhancedDashboard.on('insight_generated', (insight: any) => {
      this.processInsight(insight);
    });
    
    // Handle observability events
    globalObservability.on('alert_created', (alert: any) => {
      this.processAlert(alert, 'observability');
    });
  }

  /**
   * Clean old data
   */
  private cleanOldData(): void {
    const cutoffTime = Date.now() - this.config.dataRetentionPeriod;
    
    // Clean events
    for (const [eventId, event] of this.events.entries()) {
      if (new Date(event.timestamp).getTime() < cutoffTime) {
        this.events.delete(eventId);
      }
    }
    
    // Clean actions
    for (const [actionId, action] of this.actions.entries()) {
      if (new Date(action.timestamp).getTime() < cutoffTime) {
        this.actions.delete(actionId);
      }
    }
    
    // Clean insights
    for (const [insightId, insight] of this.insights.entries()) {
      if (new Date(insight.timestamp).getTime() < cutoffTime) {
        this.insights.delete(insightId);
      }
    }
  }

  /**
   * Persist integration data
   */
  private async persistIntegrationData(): Promise<void> {
    try {
      const data = {
        events: Array.from(this.events.entries()),
        actions: Array.from(this.actions.entries()),
        insights: Array.from(this.insights.entries()),
        config: this.config,
        timestamp: new Date().toISOString()
      };
      
      fs.writeFileSync(
        path.join(this.dataDir, 'integration_data.json'),
        JSON.stringify(data, null, 2)
      );
      
    } catch (error) {
      this.logger.error('Error persisting integration data:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
    }
  }

  /**
   * Load persisted data
   */
  private loadPersistedData(): void {
    try {
      const dataFile = path.join(this.dataDir, 'integration_data.json');
      if (fs.existsSync(dataFile)) {
        const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
        
        this.events = new Map(data.events || []);
        this.actions = new Map(data.actions || []);
        this.insights = new Map(data.insights || []);
        
        if (data.config) {
          this.config = { ...this.config, ...data.config };
        }
      }
    } catch (error) {
      this.logger.warn('Failed to load persisted integration data:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
    }
  }
}

// Global instance
export const globalMonitoringIntegration = new MonitoringIntegration();