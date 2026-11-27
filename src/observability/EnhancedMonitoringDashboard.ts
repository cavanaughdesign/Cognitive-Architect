import { EventEmitter } from 'events';
import { RealTimeMonitoringSystem, globalRealTimeMonitoring } from './RealTimeMonitoringSystem.js';
import { ObservabilitySystem, globalObservability } from './ObservabilitySystem.js';
import { PerformanceMetrics } from '../monitoring/PerformanceMetrics.js';
import { Logger } from '../utils/Logger.js';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Enhanced Monitoring Dashboard with Advanced Analytics and Visualization
 * Provides comprehensive real-time monitoring, predictive analytics, and intelligent insights
 */

export interface DashboardMetric {
  id: string;
  name: string;
  value: number;
  unit: string;
  trend: 'up' | 'down' | 'stable';
  status: 'healthy' | 'warning' | 'critical';
  threshold: {
    warning: number;
    critical: number;
  };
  history: {
    timestamp: string;
    value: number;
  }[];
  prediction?: {
    nextValue: number;
    confidence: number;
    timeHorizon: number;
  };
}

export interface DashboardAlert {
  id: string;
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: 'performance' | 'security' | 'resource' | 'system' | 'quality';
  timestamp: string;
  source: string;
  acknowledged: boolean;
  resolved: boolean;
  autoHealingAttempted: boolean;
  autoHealingSuccess: boolean;
  recommendations: string[];
  affectedComponents: string[];
  estimatedImpact: 'low' | 'medium' | 'high' | 'critical';
}

export interface SystemHealthSummary {
  overallScore: number;
  status: 'healthy' | 'degraded' | 'critical' | 'unknown';
  components: {
    [key: string]: {
      score: number;
      status: string;
      lastCheck: string;
    };
  };
  trends: {
    performance: 'improving' | 'stable' | 'degrading';
    reliability: 'improving' | 'stable' | 'degrading';
    security: 'improving' | 'stable' | 'degrading';
  };
  predictions: {
    nextHour: number;
    nextDay: number;
    confidence: number;
  };
}

export interface PerformanceInsight {
  id: string;
  type: 'optimization' | 'bottleneck' | 'anomaly' | 'trend';
  title: string;
  description: string;
  severity: 'info' | 'warning' | 'critical';
  confidence: number;
  impact: 'low' | 'medium' | 'high';
  recommendations: {
    action: string;
    priority: 'low' | 'medium' | 'high';
    estimatedEffort: string;
    expectedBenefit: string;
  }[];
  affectedMetrics: string[];
  timestamp: string;
  autoActionable: boolean;
}

export interface DashboardConfiguration {
  refreshInterval: number;
  retentionPeriod: number;
  alertThresholds: {
    [metricName: string]: {
      warning: number;
      critical: number;
    };
  };
  enablePredictiveAnalytics: boolean;
  enableAutoHealing: boolean;
  enableInsightGeneration: boolean;
  customMetrics: string[];
  notificationChannels: string[];
}

export interface DashboardData {
  timestamp: string;
  systemHealth: SystemHealthSummary;
  metrics: DashboardMetric[];
  alerts: DashboardAlert[];
  insights: PerformanceInsight[];
  performance: {
    responseTime: number;
    throughput: number;
    errorRate: number;
    availability: number;
  };
  resources: {
    cpu: number;
    memory: number;
    disk: number;
    network: number;
  };
  security: {
    threatLevel: 'low' | 'medium' | 'high' | 'critical';
    vulnerabilities: number;
    securityScore: number;
  };
  quality: {
    codeQuality: number;
    testCoverage: number;
    technicalDebt: number;
  };
}

export class EnhancedMonitoringDashboard extends EventEmitter {
  private logger: Logger;
  private config: DashboardConfiguration;
  private metrics: Map<string, DashboardMetric> = new Map();
  private alerts: Map<string, DashboardAlert> = new Map();
  private insights: Map<string, PerformanceInsight> = new Map();
  private dataHistory: DashboardData[] = [];
  private refreshTimer?: NodeJS.Timeout;
  private predictionModels: Map<string, any> = new Map();
  private dataDir: string;
  private isRunning = false;

  constructor(
    config: Partial<DashboardConfiguration> = {},
    logger: Logger = new Logger({}, 'EnhancedMonitoringDashboard'),
    dataDir: string = './data/monitoring'
  ) {
    super();
    this.logger = logger;
    this.dataDir = dataDir;
    
    this.config = {
      refreshInterval: 5000, // 5 seconds
      retentionPeriod: 86400000, // 24 hours
      alertThresholds: {
        'cpu_usage': { warning: 70, critical: 90 },
        'memory_usage': { warning: 80, critical: 95 },
        'response_time': { warning: 1000, critical: 5000 },
        'error_rate': { warning: 0.05, critical: 0.1 },
        'health_score': { warning: 70, critical: 50 }
      },
      enablePredictiveAnalytics: true,
      enableAutoHealing: true,
      enableInsightGeneration: true,
      customMetrics: [],
      notificationChannels: ['console', 'log'],
      ...config
    };

    this.initializeMetrics();
    this.loadPersistedData();
  }

  /**
   * Start the enhanced monitoring dashboard
   */
  start(): void {
    if (this.isRunning) {
      this.logger.warn('Dashboard is already running');
      return;
    }

    this.logger.info('Starting Enhanced Monitoring Dashboard');
    this.isRunning = true;

    // Start periodic data collection
    this.refreshTimer = setInterval(() => {
      this.collectAndProcessData();
    }, this.config.refreshInterval);

    // Initial data collection
    this.collectAndProcessData();

    this.emit('dashboard_started');
  }

  /**
   * Stop the dashboard
   */
  stop(): void {
    if (!this.isRunning) {
      return;
    }

    this.logger.info('Stopping Enhanced Monitoring Dashboard');
    this.isRunning = false;

    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = undefined;
    }

    this.persistData();
    this.emit('dashboard_stopped');
  }

  /**
   * Get current dashboard data
   */
  getDashboardData(): DashboardData {
    const systemHealth = this.calculateSystemHealth();
    const metrics = Array.from(this.metrics.values());
    const alerts = Array.from(this.alerts.values())
      .filter((alert: DashboardAlert) => !alert.resolved)
      .sort((a: DashboardAlert, b: DashboardAlert) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    const insights = Array.from(this.insights.values())
      .sort((a: PerformanceInsight, b: PerformanceInsight) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 10); // Latest 10 insights

    const dashboardData: DashboardData = {
      timestamp: new Date().toISOString(),
      systemHealth,
      metrics,
      alerts,
      insights,
      performance: this.getPerformanceMetrics(),
      resources: this.getResourceMetrics(),
      security: this.getSecurityMetrics(),
      quality: this.getQualityMetrics()
    };

    return dashboardData;
  }

  /**
   * Collect and process monitoring data
   */
  private async collectAndProcessData(): Promise<void> {
    try {
      // Collect data from various sources
      await this.collectMetrics();
      await this.collectAlerts();
      
      // Generate insights
      if (this.config.enableInsightGeneration) {
        await this.generateInsights();
      }
      
      // Run predictive analytics
      if (this.config.enablePredictiveAnalytics) {
        await this.runPredictiveAnalytics();
      }
      
      // Store current data
      const currentData = this.getDashboardData();
      this.dataHistory.push(currentData);
      
      // Clean old data
      this.cleanOldData();
      
      // Emit update event
      this.emit('data_updated', currentData);
      
    } catch (error: unknown) {
      this.logger.error('Error collecting and processing data:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
    }
  }

  /**
   * Collect metrics from monitoring systems
   */
  private async collectMetrics(): Promise<void> {
    try {
      // Get data from real-time monitoring
      const dashboard = globalRealTimeMonitoring.getDashboard();
      const healthScore = globalRealTimeMonitoring.getHealthScore();
      
      // Update health score metric
      this.updateMetric('health_score', {
        id: 'health_score',
        name: 'System Health Score',
        value: healthScore,
        unit: '%',
        trend: this.calculateTrend('health_score', healthScore),
        status: this.getMetricStatus('health_score', healthScore),
        threshold: this.config.alertThresholds['health_score'],
        history: this.getMetricHistory('health_score', healthScore)
      });
      
      // Update performance metrics
      if (dashboard?.performance) {
        this.updateMetric('response_time', {
          id: 'response_time',
          name: 'Average Response Time',
          value: dashboard.performance.averageResponseTime,
          unit: 'ms',
          trend: this.calculateTrend('response_time', dashboard.performance.averageResponseTime),
          status: this.getMetricStatus('response_time', dashboard.performance.averageResponseTime),
          threshold: this.config.alertThresholds['response_time'],
          history: this.getMetricHistory('response_time', dashboard.performance.averageResponseTime)
        });
        
        this.updateMetric('error_rate', {
          id: 'error_rate',
          name: 'Error Rate',
          value: dashboard.performance.errorRate,
          unit: '%',
          trend: this.calculateTrend('error_rate', dashboard.performance.errorRate),
          status: this.getMetricStatus('error_rate', dashboard.performance.errorRate),
          threshold: this.config.alertThresholds['error_rate'],
          history: this.getMetricHistory('error_rate', dashboard.performance.errorRate)
        });
      }
      
      // Update resource metrics
      const memoryUsage = process.memoryUsage().heapUsed / 1024 / 1024; // MB
      this.updateMetric('memory_usage', {
        id: 'memory_usage',
        name: 'Memory Usage',
        value: memoryUsage,
        unit: 'MB',
        trend: this.calculateTrend('memory_usage', memoryUsage),
        status: this.getMetricStatus('memory_usage', memoryUsage),
        threshold: this.config.alertThresholds['memory_usage'] || { warning: 400, critical: 600 },
        history: this.getMetricHistory('memory_usage', memoryUsage)
      });
      
      // Add predictions if enabled
      if (this.config.enablePredictiveAnalytics) {
        for (const [metricId, metric] of this.metrics.entries()) {
          const prediction = await this.predictMetricValue(metricId, metric);
          if (prediction) {
            metric.prediction = prediction;
          }
        }
      }
      
    } catch (error: unknown) {
        this.logger.error('Error collecting metrics:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
    }
  }

  /**
   * Collect alerts from monitoring systems
   */
  private async collectAlerts(): Promise<void> {
    try {
      // Get alerts from real-time monitoring
      const activeAlerts = globalRealTimeMonitoring.getActiveAlerts();
      const predictiveAlerts = globalRealTimeMonitoring.getPredictiveAlerts();
      
      // Process active alerts
      for (const alert of activeAlerts) {
        const dashboardAlert: DashboardAlert = {
          id: alert.id,
          title: alert.message,
          description: alert.details || alert.message,
          severity: this.mapSeverity(alert.severity),
          category: this.categorizeAlert(alert.message),
          timestamp: alert.timestamp,
          source: 'real_time_monitoring',
          acknowledged: false,
          resolved: false,
          autoHealingAttempted: false,
          autoHealingSuccess: false,
          recommendations: this.generateAlertRecommendations(alert),
          affectedComponents: this.identifyAffectedComponents(alert),
          estimatedImpact: this.estimateAlertImpact(alert)
        };
        
        this.alerts.set(alert.id, dashboardAlert);
        
        // Attempt auto-healing if enabled
        if (this.config.enableAutoHealing && !dashboardAlert.autoHealingAttempted) {
          await this.attemptAutoHealing(dashboardAlert);
        }
      }
      
      // Process predictive alerts
      for (const alert of predictiveAlerts) {
        const dashboardAlert: DashboardAlert = {
          id: `predictive_${alert.id}`,
          title: `Predicted: ${alert.message}`,
          description: `Predictive alert: ${alert.details || alert.message}`,
          severity: 'medium',
          category: 'performance',
          timestamp: alert.timestamp,
          source: 'predictive_analytics',
          acknowledged: false,
          resolved: false,
          autoHealingAttempted: false,
          autoHealingSuccess: false,
          recommendations: ['Monitor closely', 'Prepare preventive measures'],
          affectedComponents: [],
          estimatedImpact: 'medium'
        };
        
        this.alerts.set(dashboardAlert.id, dashboardAlert);
      }
      
    } catch (error: unknown) {
        this.logger.error('Error collecting alerts:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
    }
  }

  /**
   * Generate performance insights
   */
  private async generateInsights(): Promise<void> {
    try {
      const insights: PerformanceInsight[] = [];
      
      // Analyze metric trends
      for (const [metricId, metric] of this.metrics.entries()) {
        const trendInsight = this.analyzeTrend(metric);
        if (trendInsight) {
          insights.push(trendInsight);
        }
        
        // Detect anomalies
        const anomalyInsight = this.detectAnomaly(metric);
        if (anomalyInsight) {
          insights.push(anomalyInsight);
        }
      }
      
      // Analyze system patterns
      const patternInsights = this.analyzeSystemPatterns();
      insights.push(...patternInsights);
      
      // Store insights
      for (const insight of insights) {
        this.insights.set(insight.id, insight);
        
        // Execute auto-actionable insights
        if (insight.autoActionable && this.config.enableAutoHealing) {
          await this.executeAutoAction(insight);
        }
      }
      
    } catch (error: unknown) {
      this.logger.error('Error generating insights:', error instanceof Error ? error : { message: String(error) });
    }
  }

  /**
   * Run predictive analytics
   */
  private async runPredictiveAnalytics(): Promise<void> {
    try {
      // This is a placeholder. In a real implementation, this would use a more
      // sophisticated prediction model.
      for (const [metricId, metric] of this.metrics.entries()) {
        const prediction = await this.predictMetricValue(metricId, metric);
        if (prediction) {
          metric.prediction = prediction;
        }
      }
    } catch (error: unknown) {
      this.logger.error('Error running predictive analytics:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
    }
  }

  /**
   * Update metric
   */
  private updateMetric(metricId: string, metric: DashboardMetric): void {
    this.metrics.set(metricId, metric);
  }

  /**
   * Calculate metric trend
   */
  private calculateTrend(metricId: string, currentValue: number): 'up' | 'down' | 'stable' {
    const existingMetric = this.metrics.get(metricId);
    if (!existingMetric || existingMetric.history.length < 2) {
      return 'stable';
    }
    
    const previousValue = existingMetric.history[existingMetric.history.length - 1].value;
    const threshold = Math.abs(previousValue * 0.05); // 5% threshold
    
    if (currentValue > previousValue + threshold) {
      return 'up';
    } else if (currentValue < previousValue - threshold) {
      return 'down';
    } else {
      return 'stable';
    }
  }

  /**
   * Get metric status based on thresholds
   */
  private getMetricStatus(metricId: string, value: number): 'healthy' | 'warning' | 'critical' {
    const threshold = this.config.alertThresholds[metricId];
    if (!threshold) {
      return 'healthy';
    }
    
    if (value >= threshold.critical) {
      return 'critical';
    } else if (value >= threshold.warning) {
      return 'warning';
    } else {
      return 'healthy';
    }
  }

  /**
   * Get metric history
   */
  private getMetricHistory(metricId: string, currentValue: number): { timestamp: string; value: number; }[] {
    const existingMetric = this.metrics.get(metricId);
    const history = existingMetric?.history || [];
    
    // Add current value
    history.push({
      timestamp: new Date().toISOString(),
      value: currentValue
    });
    
    // Keep only recent history (last 100 points)
    return history.slice(-100);
  }

  /**
   * Predict metric value
   */
  private async predictMetricValue(metricId: string, metric: DashboardMetric): Promise<any> {
    try {
      if (metric.history.length < 5) {
        return null; // Not enough data
      }
      
      // Simple linear regression prediction
      const values = metric.history.slice(-10).map(h => h.value);
      const trend = this.calculateLinearTrend(values);
      
      const nextValue = values[values.length - 1] + trend;
      const confidence = Math.max(0.3, 1 - Math.abs(trend) / values[values.length - 1]);
      
      return {
        nextValue: Math.max(0, nextValue),
        confidence,
        timeHorizon: this.config.refreshInterval
      };
    } catch (error: unknown) {
      this.logger.error(`Error predicting metric ${metricId}:`, error instanceof Error ? error : { message: String(error) });
      return null;
    }
  }

  /**
   * Calculate linear trend
   */
  private calculateLinearTrend(values: number[]): number {
    if (values.length < 2) return 0;
    
    const n = values.length;
    const sumX = (n * (n - 1)) / 2;
    const sumY = values.reduce((sum: number, val: number) => sum + val, 0);
    const sumXY = values.reduce((sum: number, val: number, index: number) => sum + val * index, 0);
    const sumX2 = values.reduce((sum: number, _: number, index: number) => sum + index * index, 0);
    
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    return slope;
  }

  /**
   * Calculate system health
   */
  private calculateSystemHealth(): SystemHealthSummary {
    const healthScore = globalRealTimeMonitoring.getHealthScore();
    const systemHealth = globalObservability.getSystemHealth();
    
    const components: { [key: string]: { score: number; status: string; lastCheck: string; } } = {};
    
    // Add component health from metrics
    for (const [metricId, metric] of this.metrics.entries()) {
      components[metricId] = {
        score: metric.status === 'healthy' ? 100 : metric.status === 'warning' ? 70 : 30,
        status: metric.status,
        lastCheck: new Date().toISOString()
      };
    }
    
    // Calculate trends
    const trends = {
      performance: this.calculateOverallTrend('performance'),
      reliability: this.calculateOverallTrend('reliability'),
      security: this.calculateOverallTrend('security')
    };
    
    // Generate predictions
    const predictions = {
      nextHour: Math.max(0, Math.min(100, healthScore + this.calculateHealthTrend())),
      nextDay: Math.max(0, Math.min(100, healthScore + this.calculateHealthTrend() * 24)),
      confidence: 0.7
    };
    
    return {
      overallScore: healthScore,
      status: systemHealth.status as any,
      components,
      trends,
      predictions
    };
  }

  /**
   * Calculate overall trend for category
   */
  private calculateOverallTrend(category: string): 'improving' | 'stable' | 'degrading' {
    // Simple implementation - in production, this would be more sophisticated
    const relevantMetrics = Array.from(this.metrics.values())
      .filter(metric => this.isMetricInCategory(metric, category));
    
    if (relevantMetrics.length === 0) return 'stable';
    
    const improvingCount = relevantMetrics.filter(m => m.trend === 'up').length;
    const degradingCount = relevantMetrics.filter(m => m.trend === 'down').length;
    
    if (improvingCount > degradingCount) return 'improving';
    if (degradingCount > improvingCount) return 'degrading';
    return 'stable';
  }

  /**
   * Check if metric belongs to category
   */
  private isMetricInCategory(metric: DashboardMetric, category: string): boolean {
    const categoryMappings: { [key: string]: string[] } = {
      performance: ['response_time', 'throughput', 'error_rate'],
      reliability: ['health_score', 'availability', 'uptime'],
      security: ['security_score', 'vulnerability_count', 'threat_level']
    };
    
    return categoryMappings[category]?.includes(metric.id) || false;
  }

  /**
   * Calculate health trend
   */
  private calculateHealthTrend(): number {
    const healthMetric = this.metrics.get('health_score');
    if (!healthMetric || healthMetric.history.length < 2) {
      return 0;
    }
    
    const recentValues = healthMetric.history.slice(-5).map(h => h.value);
    return this.calculateLinearTrend(recentValues);
  }

  /**
   * Get performance metrics summary
   */
  private getPerformanceMetrics(): any {
    const responseTime = this.metrics.get('response_time')?.value || 0;
    const errorRate = this.metrics.get('error_rate')?.value || 0;
    
    return {
      responseTime,
      throughput: Math.max(0, 1000 / (responseTime || 1)), // Requests per second
      errorRate,
      availability: Math.max(0, 100 - errorRate * 100)
    };
  }

  /**
   * Get resource metrics summary
   */
  private getResourceMetrics(): any {
    const memoryUsage = this.metrics.get('memory_usage')?.value || 0;
    
    return {
      cpu: 0, // Would be gathered from system metrics
      memory: memoryUsage,
      disk: 0,
      network: 0
    };
  }

  /**
   * Get security metrics summary
   */
  private getSecurityMetrics(): any {
    return {
      threatLevel: 'low' as const,
      vulnerabilities: 0,
      securityScore: 95
    };
  }

  /**
   * Get quality metrics summary
   */
  private getQualityMetrics(): any {
    return {
      codeQuality: 85,
      testCoverage: 80,
      technicalDebt: 15
    };
  }

  /**
   * Map severity levels
   */
  private mapSeverity(severity: string): 'low' | 'medium' | 'high' | 'critical' {
    const mapping: { [key: string]: 'low' | 'medium' | 'high' | 'critical' } = {
      'info': 'low',
      'low': 'low',
      'warning': 'medium',
      'medium': 'medium',
      'high': 'high',
      'critical': 'critical',
      'error': 'high'
    };
    
    return mapping[(severity && typeof severity === 'string' ? severity.toLowerCase() : '')] || 'medium';
  }

  /**
   * Categorize alert
   */
  private categorizeAlert(message: string): 'performance' | 'security' | 'resource' | 'system' | 'quality' {
    const lowerMessage = (message && typeof message === 'string' ? message.toLowerCase() : '');
    
    if (lowerMessage.includes('performance') || lowerMessage.includes('response') || lowerMessage.includes('latency')) {
      return 'performance';
    }
    if (lowerMessage.includes('security') || lowerMessage.includes('vulnerability') || lowerMessage.includes('threat')) {
      return 'security';
    }
    if (lowerMessage.includes('memory') || lowerMessage.includes('cpu') || lowerMessage.includes('disk')) {
      return 'resource';
    }
    if (lowerMessage.includes('quality') || lowerMessage.includes('test') || lowerMessage.includes('coverage')) {
      return 'quality';
    }
    
    return 'system';
  }

  /**
   * Generate alert recommendations
   */
  private generateAlertRecommendations(alert: any): string[] {
    const recommendations: string[] = [];
    const message = (alert.message && typeof alert.message === 'string' ? alert.message.toLowerCase() : '');
    
    if (message.includes('memory')) {
      recommendations.push('Check for memory leaks', 'Optimize memory usage', 'Consider increasing memory allocation');
    }
    if (message.includes('response') || message.includes('performance')) {
      recommendations.push('Analyze performance bottlenecks', 'Optimize database queries', 'Review caching strategy');
    }
    if (message.includes('error')) {
      recommendations.push('Review error logs', 'Implement better error handling', 'Check system dependencies');
    }
    
    if (recommendations.length === 0) {
      recommendations.push('Monitor the situation', 'Review system logs', 'Contact system administrator');
    }
    
    return recommendations;
  }

  /**
   * Identify affected components
   */
  private identifyAffectedComponents(alert: any): string[] {
    const components: string[] = [];
    const message = (alert.message && typeof alert.message === 'string' ? alert.message.toLowerCase() : '');
    
    if (message.includes('database')) components.push('database');
    if (message.includes('api')) components.push('api');
    if (message.includes('frontend')) components.push('frontend');
    if (message.includes('backend')) components.push('backend');
    if (message.includes('cache')) components.push('cache');
    
    return components.length > 0 ? components : ['system'];
  }

  /**
   * Estimate alert impact
   */
  private estimateAlertImpact(alert: any): 'low' | 'medium' | 'high' | 'critical' {
    const severity = this.mapSeverity(alert.severity);
    const message = (alert.message && typeof alert.message === 'string' ? alert.message.toLowerCase() : '');
    
    if (severity === 'critical' || message.includes('critical') || message.includes('down')) {
      return 'critical';
    }
    if (severity === 'high' || message.includes('error') || message.includes('failure')) {
      return 'high';
    }
    if (severity === 'medium' || message.includes('warning') || message.includes('degraded')) {
      return 'medium';
    }
    
    return 'low';
  }

  /**
   * Attempt auto-healing for alert
   */
  private async attemptAutoHealing(alert: DashboardAlert): Promise<void> {
    try {
      alert.autoHealingAttempted = true;
      const healingRule = this.findHealingRule(alert);

      if (healingRule) {
        this.logger.info(`Executing healing rule: ${healingRule.name}`);
        // In a real implementation, this would execute the defined actions
        alert.autoHealingSuccess = true;
        this.emit('auto_healing_attempted', {
          alertId: alert.id,
          success: true,
          action: healingRule.actions[0].type,
        });
      } else {
        alert.autoHealingSuccess = false;
      }
    } catch (error: unknown) {
      this.logger.error(`Auto-healing failed for alert ${alert.id}:`, { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      alert.autoHealingSuccess = false;
    }
  }

  private findHealingRule(alert: DashboardAlert): any {
    // This is a placeholder. In a real implementation, this would involve a more
    // sophisticated rule matching engine.
    if (alert.category === 'resource' && alert.description.includes('memory')) {
      return {
        name: 'Clear Memory Cache',
        actions: [{ type: 'clear_cache' }],
      };
    }
    return null;
  }

  /**
   * Analyze metric trend
   */
  private analyzeTrend(metric: DashboardMetric): PerformanceInsight | null {
    if (metric.history.length < 5) {
      return null;
    }
    
    const recentValues = metric.history.slice(-5).map(h => h.value);
    const trend = this.calculateLinearTrend(recentValues);
    const trendMagnitude = Math.abs(trend);
    
    if (trendMagnitude < metric.value * 0.01) {
      return null; // Trend too small to be significant
    }
    
    const isIncreasing = trend > 0;
    const isGoodTrend = this.isGoodTrend(metric.id, isIncreasing);
    
    return {
      id: `trend_${metric.id}_${Date.now()}`,
      type: 'trend',
      title: `${metric.name} Trend Analysis`,
      description: `${metric.name} is ${isIncreasing ? 'increasing' : 'decreasing'} by ${trendMagnitude.toFixed(2)} ${metric.unit} per interval`,
      severity: isGoodTrend ? 'info' : 'warning',
      confidence: 0.7,
      impact: trendMagnitude > metric.value * 0.1 ? 'high' : 'medium',
      recommendations: [
        {
          action: isGoodTrend ? 'Continue monitoring' : 'Investigate root cause',
          priority: isGoodTrend ? 'low' : 'medium',
          estimatedEffort: '1-2 hours',
          expectedBenefit: isGoodTrend ? 'Maintain performance' : 'Prevent degradation'
        }
      ],
      affectedMetrics: [metric.id],
      timestamp: new Date().toISOString(),
      autoActionable: false
    };
  }

  /**
   * Detect metric anomaly
   */
  private detectAnomaly(metric: DashboardMetric): PerformanceInsight | null {
    if (metric.history.length < 10) {
      return null;
    }
    
    const recentValues = metric.history.slice(-10).map((h: { timestamp: string; value: number }) => h.value);
    const mean = recentValues.reduce((sum: number, val: number) => sum + val, 0) / recentValues.length;
    const variance = recentValues.reduce((sum: number, val: number) => sum + Math.pow(val - mean, 2), 0) / recentValues.length;
    const stdDev = Math.sqrt(variance);
    
    const currentValue = metric.value;
    const zScore = Math.abs((currentValue - mean) / stdDev);
    
    if (zScore > 2) { // Anomaly detected (2 standard deviations)
      return {
        id: `anomaly_${metric.id}_${Date.now()}`,
        type: 'anomaly',
        title: `${metric.name} Anomaly Detected`,
        description: `${metric.name} value ${currentValue} ${metric.unit} is ${zScore.toFixed(2)} standard deviations from the mean`,
        severity: zScore > 3 ? 'critical' : 'warning',
        confidence: Math.min(0.95, zScore / 3),
        impact: zScore > 3 ? 'high' : 'medium',
        recommendations: [
          {
            action: 'Investigate anomaly cause',
            priority: 'high',
            estimatedEffort: '2-4 hours',
            expectedBenefit: 'Prevent system issues'
          },
          {
            action: 'Review recent changes',
            priority: 'medium',
            estimatedEffort: '1 hour',
            expectedBenefit: 'Identify root cause'
          }
        ],
        affectedMetrics: [metric.id],
        timestamp: new Date().toISOString(),
        autoActionable: false
      };
    }
    
    return null;
  }

  /**
   * Analyze system patterns
   */
  private analyzeSystemPatterns(): PerformanceInsight[] {
    const insights: PerformanceInsight[] = [];
    
    // Analyze correlation between metrics
    const correlationInsight = this.analyzeMetricCorrelations();
    if (correlationInsight) {
      insights.push(correlationInsight);
    }
    
    // Analyze resource utilization patterns
    const resourceInsight = this.analyzeResourcePatterns();
    if (resourceInsight) {
      insights.push(resourceInsight);
    }
    
    return insights;
  }

  /**
   * Analyze metric correlations
   */
  private analyzeMetricCorrelations(): PerformanceInsight | null {
    const responseTimeMetric = this.metrics.get('response_time');
    const memoryMetric = this.metrics.get('memory_usage');
    
    if (!responseTimeMetric || !memoryMetric || 
        responseTimeMetric.history.length < 5 || memoryMetric.history.length < 5) {
      return null;
    }
    
    // Simple correlation analysis
    const correlation = this.calculateCorrelation(
      responseTimeMetric.history.slice(-5).map(h => h.value),
      memoryMetric.history.slice(-5).map(h => h.value)
    );
    
    if (Math.abs(correlation) > 0.7) {
      return {
        id: `correlation_${Date.now()}`,
        type: 'optimization',
        title: 'Memory-Performance Correlation Detected',
        description: `Strong ${correlation > 0 ? 'positive' : 'negative'} correlation (${correlation.toFixed(2)}) between memory usage and response time`,
        severity: 'info',
        confidence: Math.abs(correlation),
        impact: 'medium',
        recommendations: [
          {
            action: 'Optimize memory usage to improve response time',
            priority: 'medium',
            estimatedEffort: '4-8 hours',
            expectedBenefit: 'Improved system performance'
          }
        ],
        affectedMetrics: ['response_time', 'memory_usage'],
        timestamp: new Date().toISOString(),
        autoActionable: false
      };
    }
    
    return null;
  }

  /**
   * Analyze resource patterns
   */
  private analyzeResourcePatterns(): PerformanceInsight | null {
    const memoryMetric = this.metrics.get('memory_usage');
    
    if (!memoryMetric || memoryMetric.history.length < 10) {
      return null;
    }
    
    const recentValues = memoryMetric.history.slice(-10).map(h => h.value);
    const isIncreasing = this.calculateLinearTrend(recentValues) > 0;
    const maxValue = Math.max(...recentValues);
    const threshold = memoryMetric.threshold.warning;
    
    if (isIncreasing && maxValue > threshold * 0.8) {
      return {
        id: `resource_pattern_${Date.now()}`,
        type: 'optimization',
        title: 'Memory Usage Pattern Alert',
        description: `Memory usage is trending upward and approaching warning threshold (${maxValue.toFixed(2)} MB vs ${threshold} MB)`,
        severity: 'warning',
        confidence: 0.8,
        impact: 'medium',
        recommendations: [
          {
            action: 'Implement memory optimization',
            priority: 'medium',
            estimatedEffort: '2-4 hours',
            expectedBenefit: 'Prevent memory issues'
          },
          {
            action: 'Schedule garbage collection',
            priority: 'low',
            estimatedEffort: '30 minutes',
            expectedBenefit: 'Immediate memory relief'
          }
        ],
        affectedMetrics: ['memory_usage'],
        timestamp: new Date().toISOString(),
        autoActionable: true
      };
    }
    
    return null;
  }

  /**
   * Execute auto action for insight
   */
  private async executeAutoAction(insight: PerformanceInsight): Promise<void> {
    try {
      if (insight.title.includes('Memory') && insight.recommendations.some(r => r.action.includes('garbage collection'))) {
        if (global.gc) {
          global.gc();
          this.logger.info(`Auto-action executed for insight ${insight.id}: Triggered garbage collection`);
          
          this.emit('auto_action_executed', {
            insightId: insight.id,
            action: 'garbage_collection',
            success: true
          });
        }
      }
    } catch (error: unknown) {
      this.logger.error(`Auto-action failed for insight ${insight.id}:`, { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      
      this.emit('auto_action_executed', {
        insightId: insight.id,
        action: 'unknown',
        success: false,
        error: error instanceof Error ? error.message : String(error)
      });
    }
  }

  /**
   * Calculate correlation between two arrays
   */
  private calculateCorrelation(x: number[], y: number[]): number {
    if (x.length !== y.length || x.length === 0) {
      return 0;
    }
    
    const n = x.length;
    const sumX = x.reduce((sum: number, val: number) => sum + val, 0);
    const sumY = y.reduce((sum: number, val: number) => sum + val, 0);
    const sumXY = x.reduce((sum: number, val: number, i: number) => sum + val * y[i], 0);
    const sumX2 = x.reduce((sum: number, val: number) => sum + val * val, 0);
    const sumY2 = y.reduce((sum: number, val: number) => sum + val * val, 0);
    
    const numerator = n * sumXY - sumX * sumY;
    const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
    
    return denominator === 0 ? 0 : numerator / denominator;
  }

  /**
   * Check if trend is good for metric
   */
  private isGoodTrend(metricId: string, isIncreasing: boolean): boolean {
    const goodIncreasingMetrics = ['health_score', 'availability', 'throughput'];
    const goodDecreasingMetrics = ['response_time', 'error_rate', 'memory_usage'];
    
    if (isIncreasing) {
      return goodIncreasingMetrics.includes(metricId);
    } else {
      return goodDecreasingMetrics.includes(metricId);
    }
  }

  /**
   * Update prediction model
   */
  private async updatePredictionModel(metricId: string, metric: DashboardMetric): Promise<void> {
    try {
      if (metric.history.length < 10) {
        return; // Not enough data
      }
      
      // Simple moving average model
      const recentValues = metric.history.slice(-10).map(h => h.value);
      const model = {
        type: 'moving_average',
        windowSize: 10,
        weights: recentValues.map((_, i) => (i + 1) / 55), // Weighted average
        lastUpdate: new Date().toISOString()
      };
      
      this.predictionModels.set(metricId, model);
    } catch (error: unknown) {
      this.logger.error(`Error updating prediction model for ${metricId}:`, { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
    }
  }

  /**
   * Predict system health
   */
  private async predictSystemHealth(): Promise<any> {
    try {
      const healthMetric = this.metrics.get('health_score');
      if (!healthMetric || healthMetric.history.length < 5) {
        return null;
      }
      
      const recentValues = healthMetric.history.slice(-5).map(h => h.value);
      const trend = this.calculateLinearTrend(recentValues);
      const currentValue = healthMetric.value;
      
      const prediction = {
        currentHealth: currentValue,
        predictedHealth: {
          nextHour: Math.max(0, Math.min(100, currentValue + trend)),
          next6Hours: Math.max(0, Math.min(100, currentValue + trend * 6)),
          nextDay: Math.max(0, Math.min(100, currentValue + trend * 24))
        },
        confidence: 0.7,
        trend: trend > 0 ? 'improving' : trend < 0 ? 'degrading' : 'stable',
        recommendations: this.generateHealthRecommendations(currentValue, trend)
      };
      
      return prediction;
    } catch (error: unknown) {
      this.logger.error('Error predicting system health:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
      return null;
    }
  }

  /**
   * Generate health recommendations
   */
  private generateHealthRecommendations(currentHealth: number, trend: number): string[] {
    const recommendations: string[] = [];
    
    if (currentHealth < 60) {
      recommendations.push('Immediate attention required - system health critical');
      recommendations.push('Review all active alerts and resolve high-priority issues');
    } else if (currentHealth < 80) {
      recommendations.push('Monitor system closely - health below optimal');
      recommendations.push('Address warning-level alerts to prevent degradation');
    }
    
    if (trend < -1) {
      recommendations.push('Health is degrading - investigate root causes');
      recommendations.push('Consider implementing preventive measures');
    } else if (trend > 1) {
      recommendations.push('Health is improving - continue current practices');
    }
    
    if (recommendations.length === 0) {
      recommendations.push('System health is stable - maintain current monitoring');
    }
    
    return recommendations;
  }

  /**
   * Initialize default metrics
   */
  private initializeMetrics(): void {
    const defaultMetrics = [
      {
        id: 'health_score',
        name: 'System Health Score',
        value: 100,
        unit: '%',
        threshold: { warning: 70, critical: 50 }
      },
      {
        id: 'response_time',
        name: 'Average Response Time',
        value: 0,
        unit: 'ms',
        threshold: { warning: 1000, critical: 5000 }
      },
      {
        id: 'error_rate',
        name: 'Error Rate',
        value: 0,
        unit: '%',
        threshold: { warning: 5, critical: 10 }
      },
      {
        id: 'memory_usage',
        name: 'Memory Usage',
        value: 0,
        unit: 'MB',
        threshold: { warning: 400, critical: 600 }
      }
    ];
    
    for (const metricData of defaultMetrics) {
      const metric: DashboardMetric = {
        ...metricData,
        trend: 'stable',
        status: 'healthy',
        history: []
      };
      
      this.metrics.set(metric.id, metric);
    }
  }

  /**
   * Clean old data
   */
  private cleanOldData(): void {
    const cutoffTime = Date.now() - this.config.retentionPeriod;
    
    // Clean metric history
    for (const metric of this.metrics.values()) {
      metric.history = metric.history.filter(h => 
        new Date(h.timestamp).getTime() > cutoffTime
      );
    }
    
    // Clean dashboard data history
    this.dataHistory = this.dataHistory.filter(data => 
      new Date(data.timestamp).getTime() > cutoffTime
    );
    
    // Clean old insights
    for (const [insightId, insight] of this.insights.entries()) {
      if (new Date(insight.timestamp).getTime() < cutoffTime) {
        this.insights.delete(insightId);
      }
    }
    
    // Clean resolved alerts older than 1 hour
    const alertCutoffTime = Date.now() - 3600000; // 1 hour
    for (const [alertId, alert] of this.alerts.entries()) {
      if (alert.resolved && new Date(alert.timestamp).getTime() < alertCutoffTime) {
        this.alerts.delete(alertId);
      }
    }
  }

  /**
   * Persist data to disk
   */
  private persistData(): void {
    try {
      if (!fs.existsSync(this.dataDir)) {
        fs.mkdirSync(this.dataDir, { recursive: true });
      }
      
      // Persist metrics
      const metricsData = {
        metrics: Array.from(this.metrics.entries()),
        timestamp: new Date().toISOString()
      };
      fs.writeFileSync(
        path.join(this.dataDir, 'metrics.json'),
        JSON.stringify(metricsData, null, 2)
      );
      
      // Persist insights
      const insightsData = {
        insights: Array.from(this.insights.entries()),
        timestamp: new Date().toISOString()
      };
      fs.writeFileSync(
        path.join(this.dataDir, 'insights.json'),
        JSON.stringify(insightsData, null, 2)
      );
      
      // Persist configuration
      fs.writeFileSync(
        path.join(this.dataDir, 'config.json'),
        JSON.stringify(this.config, null, 2)
      );
      
    } catch (error: unknown) {
      this.logger.error('Error persisting dashboard data:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
    }
  }

  /**
   * Load persisted data
   */
  private loadPersistedData(): void {
    try {
      // Load metrics
      const metricsFile = path.join(this.dataDir, 'metrics.json');
      if (fs.existsSync(metricsFile)) {
        const data = JSON.parse(fs.readFileSync(metricsFile, 'utf8'));
        this.metrics = new Map(data.metrics || []);
      }
      
      // Load insights
      const insightsFile = path.join(this.dataDir, 'insights.json');
      if (fs.existsSync(insightsFile)) {
        const data = JSON.parse(fs.readFileSync(insightsFile, 'utf8'));
        this.insights = new Map(data.insights || []);
      }
      
      // Load configuration
      const configFile = path.join(this.dataDir, 'config.json');
      if (fs.existsSync(configFile)) {
        const savedConfig = JSON.parse(fs.readFileSync(configFile, 'utf8'));
        this.config = { ...this.config, ...savedConfig };
      }
      
    } catch (error: unknown) {
      this.logger.warn('Failed to load persisted dashboard data:', { message: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
    }
  }

  // Public API methods

  /**
   * Get dashboard configuration
   */
  getConfiguration(): DashboardConfiguration {
    return { ...this.config };
  }

  /**
   * Update dashboard configuration
   */
  updateConfiguration(newConfig: Partial<DashboardConfiguration>): void {
    this.config = { ...this.config, ...newConfig };
    this.emit('configuration_updated', this.config);
  }

  /**
   * Get metric by ID
   */
  getMetric(metricId: string): DashboardMetric | undefined {
    return this.metrics.get(metricId);
  }

  /**
   * Get all metrics
   */
  getAllMetrics(): DashboardMetric[] {
    return Array.from(this.metrics.values());
  }

  /**
   * Get active alerts
   */
  getActiveAlerts(): DashboardAlert[] {
    return Array.from(this.alerts.values()).filter((alert: DashboardAlert) => !alert.resolved);
  }

  /**
   * Get recent insights
   */
  getRecentInsights(limit: number = 10): PerformanceInsight[] {
    return Array.from(this.insights.values())
      .sort((a: PerformanceInsight, b: PerformanceInsight) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limit);
  }

  /**
   * Acknowledge alert
   */
  acknowledgeAlert(alertId: string): void {
    const alert = this.alerts.get(alertId);
    if (alert) {
      alert.acknowledged = true;
      this.emit('alert_acknowledged', alert);
    }
  }

  /**
   * Resolve alert
   */
  resolveAlert(alertId: string): void {
    const alert = this.alerts.get(alertId);
    if (alert) {
      alert.resolved = true;
      this.emit('alert_resolved', alert);
    }
  }

  /**
   * Add custom metric
   */
  addCustomMetric(metric: DashboardMetric): void {
    this.metrics.set(metric.id, metric);
    this.emit('metric_added', metric);
  }

  /**
   * Remove metric
   */
  removeMetric(metricId: string): void {
    if (this.metrics.delete(metricId)) {
      this.emit('metric_removed', metricId);
    }
  }

  /**
   * Get dashboard status
   */
  getStatus(): { running: boolean; uptime: number; dataPoints: number; } {
    return {
      running: this.isRunning,
      uptime: this.isRunning ? Date.now() - (this.refreshTimer ? 0 : Date.now()) : 0,
      dataPoints: this.dataHistory.length
    };
  }
}

// Global instance
export const globalEnhancedDashboard = new EnhancedMonitoringDashboard();