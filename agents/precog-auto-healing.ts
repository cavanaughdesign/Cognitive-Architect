#!/usr/bin/env node

/**
 * 🔧 Auto-Healing System for Precognitive Agent System
 * 
 * Implements proactive failure detection, automated remediation, and system recovery
 * for enhanced reliability and autonomous operation of Agatha, Arthur, and Dash agents.
 */

import { EventEmitter } from 'events';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { PrecogAgent, PrecogPrediction } from './precog-system.js';
import { EnhancedPrediction } from './precog-predictive-engine.js';
import { LearningMetrics } from './precog-realtime-learning.js';
import { CollaborationMetrics } from './precog-collaboration.js';

// =============================================================================
// 🔧 AUTO-HEALING INTERFACES
// =============================================================================

export interface HealthMetric {
  metric_id: string;
  component: string;
  metric_name: string;
  current_value: number;
  threshold_warning: number;
  threshold_critical: number;
  trend: 'improving' | 'stable' | 'degrading' | 'critical';
  last_updated: string;
  metadata: {
    unit: string;
    description: string;
    collection_interval: number; // milliseconds
    retention_period: number; // milliseconds
  };
}

export interface FailurePattern {
  pattern_id: string;
  pattern_name: string;
  component: string;
  failure_type: 'performance' | 'availability' | 'accuracy' | 'resource' | 'integration' | 'security';
  detection_rules: {
    metric_conditions: Array<{
      metric_name: string;
      operator: '>' | '<' | '==' | '!=' | '>=' | '<=';
      threshold: number;
      duration: number; // milliseconds
    }>;
    pattern_conditions: Array<{
      pattern_type: 'sequence' | 'frequency' | 'correlation' | 'anomaly';
      parameters: Record<string, any>;
    }>;
  };
  confidence_threshold: number;
  remediation_actions: RemediationAction[];
  escalation_rules: EscalationRule[];
  last_detected: string;
  detection_count: number;
  success_rate: number;
}

export interface RemediationAction {
  action_id: string;
  action_name: string;
  action_type: 'restart' | 'reconfigure' | 'scale' | 'failover' | 'cleanup' | 'optimize' | 'notify';
  target_component: string;
  parameters: Record<string, any>;
  execution_timeout: number; // milliseconds
  retry_count: number;
  retry_delay: number; // milliseconds
  prerequisites: string[];
  side_effects: string[];
  rollback_action?: RemediationAction;
  success_criteria: Array<{
    metric_name: string;
    expected_value: number;
    tolerance: number;
    check_delay: number; // milliseconds
  }>;
  risk_level: 'low' | 'medium' | 'high' | 'critical';
}

export interface EscalationRule {
  rule_id: string;
  trigger_conditions: Array<{
    condition_type: 'failure_count' | 'time_elapsed' | 'severity_level' | 'impact_scope';
    threshold: number;
    time_window: number; // milliseconds
  }>;
  escalation_actions: Array<{
    action_type: 'notify_admin' | 'emergency_shutdown' | 'manual_intervention' | 'external_alert';
    parameters: Record<string, any>;
    delay: number; // milliseconds
  }>;
  priority: 'low' | 'medium' | 'high' | 'critical';
}

export interface HealthCheckResult {
  check_id: string;
  component: string;
  check_type: 'basic' | 'deep' | 'integration' | 'performance' | 'security';
  status: 'healthy' | 'warning' | 'critical' | 'unknown';
  score: number; // 0-1
  metrics: HealthMetric[];
  issues: Array<{
    issue_id: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    description: string;
    impact: string;
    recommended_actions: string[];
  }>;
  recommendations: string[];
  timestamp: string;
  execution_time: number; // milliseconds
}

export interface RecoveryPlan {
  plan_id: string;
  failure_scenario: string;
  affected_components: string[];
  recovery_steps: Array<{
    step_id: string;
    step_name: string;
    action: RemediationAction;
    dependencies: string[];
    estimated_duration: number; // milliseconds
    success_probability: number;
  }>;
  total_estimated_time: number; // milliseconds
  success_probability: number;
  rollback_plan: RecoveryPlan | null;
  validation_checks: Array<{
    check_name: string;
    check_function: string;
    expected_result: any;
  }>;
  created_at: string;
  last_updated: string;
}

export interface AutoHealingEvent {
  event_id: string;
  event_type: 'failure_detected' | 'remediation_started' | 'remediation_completed' | 'escalation_triggered' | 'recovery_completed';
  component: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  failure_pattern?: FailurePattern;
  remediation_action?: RemediationAction;
  recovery_plan?: RecoveryPlan;
  metrics_snapshot: HealthMetric[];
  timestamp: string;
  resolution_time?: number; // milliseconds
  success: boolean;
  metadata: Record<string, any>;
}

export interface AutoHealingConfig {
  health_check_interval: number; // milliseconds
  metric_collection_interval: number; // milliseconds
  failure_detection_sensitivity: number; // 0-1
  auto_remediation_enabled: boolean;
  max_concurrent_remediations: number;
  escalation_timeout: number; // milliseconds
  recovery_validation_timeout: number; // milliseconds
  metric_retention_period: number; // milliseconds
  event_retention_period: number; // milliseconds
  predictive_analysis_enabled: boolean;
  learning_enabled: boolean;
  notification_channels: string[];
}

export interface SystemRecoveryState {
  recovery_id: string;
  status: 'planning' | 'executing' | 'validating' | 'completed' | 'failed' | 'rolled_back';
  current_step: number;
  total_steps: number;
  start_time: string;
  estimated_completion: string;
  actual_completion?: string;
  success_rate: number;
  affected_components: string[];
  recovery_plan: RecoveryPlan;
  execution_log: Array<{
    step_id: string;
    status: 'pending' | 'executing' | 'completed' | 'failed' | 'skipped';
    start_time: string;
    end_time?: string;
    result?: any;
    error?: string;
  }>;
}

// =============================================================================
// 🔧 AUTO-HEALING SYSTEM
// =============================================================================

export class AutoHealingSystem extends EventEmitter {
  private config: AutoHealingConfig;
  private healthMetrics: Map<string, HealthMetric[]> = new Map();
  private failurePatterns: Map<string, FailurePattern> = new Map();
  private remediationActions: Map<string, RemediationAction> = new Map();
  private recoveryPlans: Map<string, RecoveryPlan> = new Map();
  private autoHealingEvents: AutoHealingEvent[] = [];
  private activeRecoveries: Map<string, SystemRecoveryState> = new Map();
  private healthCheckHistory: Map<string, HealthCheckResult[]> = new Map();
  private metricHistory: Map<string, Array<{ timestamp: string; value: number }>> = new Map();
  private isRunning: boolean = false;
  private healthCheckTimer?: NodeJS.Timeout;
  private metricCollectionTimer?: NodeJS.Timeout;
  private predictiveAnalysisTimer?: NodeJS.Timeout;

  constructor(config: Partial<AutoHealingConfig> = {}) {
    super();
    
    this.config = {
      health_check_interval: 30000, // 30 seconds
      metric_collection_interval: 10000, // 10 seconds
      failure_detection_sensitivity: 0.8,
      auto_remediation_enabled: true,
      max_concurrent_remediations: 3,
      escalation_timeout: 300000, // 5 minutes
      recovery_validation_timeout: 120000, // 2 minutes
      metric_retention_period: 7 * 24 * 60 * 60 * 1000, // 7 days
      event_retention_period: 30 * 24 * 60 * 60 * 1000, // 30 days
      predictive_analysis_enabled: true,
      learning_enabled: true,
      notification_channels: ['console', 'email'],
      ...config
    };
    
    this.initializeAutoHealingSystem();
  }

  /**
   * Initialize the auto-healing system
   */
  private initializeAutoHealingSystem(): void {
    this.setupDefaultFailurePatterns();
    this.setupDefaultRemediationActions();
    this.setupDefaultRecoveryPlans();
    this.initializeHealthMetrics();
    
    console.log('🔧 Auto-Healing System initialized');
  }

  /**
   * Start the auto-healing system
   */
  start(): void {
    if (this.isRunning) {
      console.log('⚠️ Auto-Healing System is already running');
      return;
    }
    
    this.isRunning = true;
    
    // Start health check timer
    this.healthCheckTimer = setInterval(() => {
      this.performSystemHealthCheck();
    }, this.config.health_check_interval);
    
    // Start metric collection timer
    this.metricCollectionTimer = setInterval(() => {
      this.collectSystemMetrics();
    }, this.config.metric_collection_interval);
    
    // Start predictive analysis timer
    if (this.config.predictive_analysis_enabled) {
      this.predictiveAnalysisTimer = setInterval(() => {
        this.performPredictiveAnalysis();
      }, 60000); // Every minute
    }
    
    // Perform initial health check
    this.performSystemHealthCheck();
    
    console.log('🚀 Auto-Healing System started');
    this.emit('system_started');
  }

  /**
   * Stop the auto-healing system
   */
  stop(): void {
    if (!this.isRunning) {
      console.log('⚠️ Auto-Healing System is not running');
      return;
    }
    
    this.isRunning = false;
    
    // Clear timers
    if (this.healthCheckTimer) {
      clearInterval(this.healthCheckTimer);
      this.healthCheckTimer = undefined;
    }
    
    if (this.metricCollectionTimer) {
      clearInterval(this.metricCollectionTimer);
      this.metricCollectionTimer = undefined;
    }
    
    if (this.predictiveAnalysisTimer) {
      clearInterval(this.predictiveAnalysisTimer);
      this.predictiveAnalysisTimer = undefined;
    }
    
    // Complete active recoveries
    for (const [recoveryId, recovery] of Array.from(this.activeRecoveries)) {
      console.log(`Completing active recovery: ${recoveryId}`);
      recovery.status = 'completed';
    }
    
    console.log('🛑 Auto-Healing System stopped');
    this.emit('system_stopped');
  }

  /**
   * Perform comprehensive system health check
   */
  async performSystemHealthCheck(): Promise<HealthCheckResult[]> {
    const components = ['agatha', 'arthur', 'dash', 'collaboration', 'learning', 'ml_analytics'];
    const results: HealthCheckResult[] = [];
    
    for (const component of components) {
      try {
        const result = await this.performComponentHealthCheck(component);
        results.push(result);
        
        // Store health check history
        const history = this.healthCheckHistory.get(component) || [];
        history.push(result);
        
        // Limit history size
        if (history.length > 100) {
          history.splice(0, history.length - 100);
        }
        
        this.healthCheckHistory.set(component, history);
        
        // Check for failures
        if (result.status === 'critical' || result.status === 'warning') {
          await this.handleHealthCheckFailure(result);
        }
        
      } catch (error) {
        console.error(`Health check failed for component ${component}:`, error);
        
        const errorResult: HealthCheckResult = {
          check_id: `health_${Date.now()}_${component}`,
          component,
          check_type: 'basic',
          status: 'critical',
          score: 0,
          metrics: [],
          issues: [{
            issue_id: `issue_${Date.now()}`,
            severity: 'critical',
            description: `Health check failed: ${error}`,
            impact: 'Component unavailable',
            recommended_actions: ['Restart component', 'Check logs', 'Manual intervention']
          }],
          recommendations: ['Immediate manual intervention required'],
          timestamp: new Date().toISOString(),
          execution_time: 0
        };
        
        results.push(errorResult);
        await this.handleHealthCheckFailure(errorResult);
      }
    }
    
    // Emit health check completed event
    this.emit('health_check_completed', results);
    
    return results;
  }

  /**
   * Perform health check for a specific component
   */
  private async performComponentHealthCheck(component: string): Promise<HealthCheckResult> {
    const startTime = Date.now();
    const checkId = `health_${startTime}_${component}`;
    
    const metrics = await this.collectComponentMetrics(component);
    const issues = [];
    const recommendations: string[] = [];
    let status: HealthCheckResult['status'] = 'healthy';
    let score = 1.0;
    
    // Analyze metrics for issues
    for (const metric of metrics) {
      if (metric.current_value >= metric.threshold_critical) {
        status = 'critical';
        score = Math.min(score, 0.2);
        issues.push({
          issue_id: `issue_${Date.now()}_${metric.metric_id}`,
          severity: 'critical' as const,
          description: `${metric.metric_name} is at critical level: ${metric.current_value}`,
          impact: 'Severe performance degradation or service unavailability',
          recommended_actions: ['Immediate remediation required', 'Check system resources']
        });
      } else if (metric.current_value >= metric.threshold_warning) {
        if (status === 'healthy') status = 'warning';
        score = Math.min(score, 0.6);
        issues.push({
          issue_id: `issue_${Date.now()}_${metric.metric_id}`,
          severity: 'medium' as const,
          description: `${metric.metric_name} is above warning threshold: ${metric.current_value}`,
          impact: 'Potential performance impact',
          recommended_actions: ['Monitor closely', 'Consider optimization']
        });
      }
    }
    
    // Component-specific health checks
    switch (component) {
      case 'agatha':
      case 'arthur':
      case 'dash':
        await this.checkAgentHealth(component, metrics, issues, recommendations);
        break;
      case 'collaboration':
        await this.checkCollaborationHealth(metrics, issues, recommendations);
        break;
      case 'learning':
        await this.checkLearningHealth(metrics, issues, recommendations);
        break;
      case 'ml_analytics':
        await this.checkMLAnalyticsHealth(metrics, issues, recommendations);
        break;
    }
    
    // Generate recommendations based on issues
    if (issues.length === 0) {
      recommendations.push('System is operating normally');
    } else {
      recommendations.push('Review and address identified issues');
      if (issues.some(i => i.severity === 'critical')) {
        recommendations.push('Immediate attention required for critical issues');
      }
    }
    
    const result: HealthCheckResult = {
      check_id: checkId,
      component,
      check_type: 'basic',
      status,
      score,
      metrics,
      issues,
      recommendations,
      timestamp: new Date().toISOString(),
      execution_time: Date.now() - startTime
    };
    
    return result;
  }

  /**
   * Collect system metrics
   */
  private async collectSystemMetrics(): Promise<void> {
    const components = ['agatha', 'arthur', 'dash', 'collaboration', 'learning', 'ml_analytics'];
    
    for (const component of components) {
      try {
        const metrics = await this.collectComponentMetrics(component);
        this.healthMetrics.set(component, metrics);
        
        // Store metric history
        for (const metric of metrics) {
          const historyKey = `${component}_${metric.metric_name}`;
          const history = this.metricHistory.get(historyKey) || [];
          
          history.push({
            timestamp: new Date().toISOString(),
            value: metric.current_value
          });
          
          // Limit history size and apply retention policy
          const cutoffTime = Date.now() - this.config.metric_retention_period;
          const filteredHistory = history.filter(entry => 
            new Date(entry.timestamp).getTime() > cutoffTime
          );
          
          this.metricHistory.set(historyKey, filteredHistory);
        }
        
      } catch (error) {
        console.error(`Failed to collect metrics for component ${component}:`, error);
      }
    }
  }

  /**
   * Collect metrics for a specific component
   */
  private async collectComponentMetrics(component: string): Promise<HealthMetric[]> {
    const metrics: HealthMetric[] = [];
    const timestamp = new Date().toISOString();
    
    switch (component) {
      case 'agatha':
      case 'arthur':
      case 'dash':
        // Agent-specific metrics
        metrics.push(
          {
            metric_id: `${component}_response_time`,
            component,
            metric_name: 'response_time',
            current_value: Math.random() * 1000 + 100, // Simulated
            threshold_warning: 500,
            threshold_critical: 1000,
            trend: 'stable',
            last_updated: timestamp,
            metadata: {
              unit: 'milliseconds',
              description: 'Average response time for predictions',
              collection_interval: this.config.metric_collection_interval,
              retention_period: this.config.metric_retention_period
            }
          },
          {
            metric_id: `${component}_accuracy`,
            component,
            metric_name: 'accuracy',
            current_value: 0.8 + Math.random() * 0.15, // Simulated
            threshold_warning: 0.7,
            threshold_critical: 0.5,
            trend: 'stable',
            last_updated: timestamp,
            metadata: {
              unit: 'percentage',
              description: 'Prediction accuracy rate',
              collection_interval: this.config.metric_collection_interval,
              retention_period: this.config.metric_retention_period
            }
          },
          {
            metric_id: `${component}_memory_usage`,
            component,
            metric_name: 'memory_usage',
            current_value: Math.random() * 80 + 10, // Simulated
            threshold_warning: 70,
            threshold_critical: 90,
            trend: 'stable',
            last_updated: timestamp,
            metadata: {
              unit: 'percentage',
              description: 'Memory utilization',
              collection_interval: this.config.metric_collection_interval,
              retention_period: this.config.metric_retention_period
            }
          }
        );
        break;
        
      case 'collaboration':
        metrics.push(
          {
            metric_id: 'collaboration_success_rate',
            component,
            metric_name: 'success_rate',
            current_value: 0.85 + Math.random() * 0.1, // Simulated
            threshold_warning: 0.7,
            threshold_critical: 0.5,
            trend: 'stable',
            last_updated: timestamp,
            metadata: {
              unit: 'percentage',
              description: 'Collaboration success rate',
              collection_interval: this.config.metric_collection_interval,
              retention_period: this.config.metric_retention_period
            }
          },
          {
            metric_id: 'collaboration_latency',
            component,
            metric_name: 'latency',
            current_value: Math.random() * 2000 + 500, // Simulated
            threshold_warning: 1500,
            threshold_critical: 3000,
            trend: 'stable',
            last_updated: timestamp,
            metadata: {
              unit: 'milliseconds',
              description: 'Average collaboration completion time',
              collection_interval: this.config.metric_collection_interval,
              retention_period: this.config.metric_retention_period
            }
          }
        );
        break;
        
      case 'learning':
        metrics.push(
          {
            metric_id: 'learning_rate',
            component,
            metric_name: 'learning_rate',
            current_value: Math.random() * 0.1 + 0.05, // Simulated
            threshold_warning: 0.02,
            threshold_critical: 0.01,
            trend: 'stable',
            last_updated: timestamp,
            metadata: {
              unit: 'rate',
              description: 'Learning adaptation rate',
              collection_interval: this.config.metric_collection_interval,
              retention_period: this.config.metric_retention_period
            }
          },
          {
            metric_id: 'model_performance',
            component,
            metric_name: 'model_performance',
            current_value: 0.8 + Math.random() * 0.15, // Simulated
            threshold_warning: 0.7,
            threshold_critical: 0.5,
            trend: 'improving',
            last_updated: timestamp,
            metadata: {
              unit: 'score',
              description: 'Overall model performance score',
              collection_interval: this.config.metric_collection_interval,
              retention_period: this.config.metric_retention_period
            }
          }
        );
        break;
        
      case 'ml_analytics':
        metrics.push(
          {
            metric_id: 'pattern_detection_rate',
            component,
            metric_name: 'pattern_detection_rate',
            current_value: Math.random() * 0.3 + 0.1, // Simulated
            threshold_warning: 0.05,
            threshold_critical: 0.02,
            trend: 'stable',
            last_updated: timestamp,
            metadata: {
              unit: 'rate',
              description: 'Rate of pattern detection',
              collection_interval: this.config.metric_collection_interval,
              retention_period: this.config.metric_retention_period
            }
          },
          {
            metric_id: 'anomaly_detection_accuracy',
            component,
            metric_name: 'anomaly_detection_accuracy',
            current_value: 0.85 + Math.random() * 0.1, // Simulated
            threshold_warning: 0.7,
            threshold_critical: 0.5,
            trend: 'stable',
            last_updated: timestamp,
            metadata: {
              unit: 'percentage',
              description: 'Anomaly detection accuracy',
              collection_interval: this.config.metric_collection_interval,
              retention_period: this.config.metric_retention_period
            }
          }
        );
        break;
    }
    
    return metrics;
  }

  /**
   * Handle health check failure
   */
  private async handleHealthCheckFailure(result: HealthCheckResult): Promise<void> {
    console.log(`🚨 Health check failure detected for ${result.component}: ${result.status}`);
    
    // Create auto-healing event
    const event: AutoHealingEvent = {
      event_id: `event_${Date.now()}_${result.component}`,
      event_type: 'failure_detected',
      component: result.component,
      severity: result.status === 'critical' ? 'critical' : 'medium',
      description: `Health check failure: ${result.issues.map(i => i.description).join(', ')}`,
      metrics_snapshot: result.metrics,
      timestamp: new Date().toISOString(),
      success: false,
      metadata: { health_check_result: result }
    };
    
    this.autoHealingEvents.push(event);
    this.emit('failure_detected', event);
    
    // Detect failure patterns
    const detectedPatterns = await this.detectFailurePatterns(result);
    
    if (detectedPatterns.length > 0 && this.config.auto_remediation_enabled) {
      for (const pattern of detectedPatterns) {
        await this.executeRemediationPlan(pattern, result);
      }
    } else {
      // No patterns detected or auto-remediation disabled
      console.log(`No remediation patterns found for ${result.component} or auto-remediation disabled`);
      await this.escalateFailure(result);
    }
  }

  /**
   * Detect failure patterns
   */
  private async detectFailurePatterns(result: HealthCheckResult): Promise<FailurePattern[]> {
    const detectedPatterns: FailurePattern[] = [];
    
    for (const [patternId, pattern] of Array.from(this.failurePatterns)) {
      if (pattern.component !== result.component && pattern.component !== 'all') {
        continue;
      }
      
      let patternMatches = true;
      let confidence = 0;
      
      // Check metric conditions
      for (const condition of pattern.detection_rules.metric_conditions) {
        const metric = result.metrics.find(m => m.metric_name === condition.metric_name);
        if (!metric) {
          patternMatches = false;
          break;
        }
        
        const meetsCondition = this.evaluateMetricCondition(metric.current_value, condition.operator, condition.threshold);
        if (!meetsCondition) {
          patternMatches = false;
          break;
        }
        
        confidence += 0.3;
      }
      
      // Check pattern conditions
      if (patternMatches) {
        for (const condition of pattern.detection_rules.pattern_conditions) {
          const conditionMet = await this.evaluatePatternCondition(condition, result);
          if (!conditionMet) {
            patternMatches = false;
            break;
          }
          
          confidence += 0.2;
        }
      }
      
      if (patternMatches && confidence >= pattern.confidence_threshold) {
        pattern.last_detected = new Date().toISOString();
        pattern.detection_count++;
        detectedPatterns.push(pattern);
        
        console.log(`🎯 Failure pattern detected: ${pattern.pattern_name} (confidence: ${confidence})`);
      }
    }
    
    return detectedPatterns;
  }

  /**
   * Execute remediation plan
   */
  private async executeRemediationPlan(pattern: FailurePattern, healthResult: HealthCheckResult): Promise<void> {
    console.log(`🔧 Executing remediation plan for pattern: ${pattern.pattern_name}`);
    
    const remediationEvent: AutoHealingEvent = {
      event_id: `event_${Date.now()}_remediation`,
      event_type: 'remediation_started',
      component: pattern.component,
      severity: 'medium',
      description: `Starting remediation for pattern: ${pattern.pattern_name}`,
      failure_pattern: pattern,
      metrics_snapshot: healthResult.metrics,
      timestamp: new Date().toISOString(),
      success: false,
      metadata: { pattern_id: pattern.pattern_id }
    };
    
    this.autoHealingEvents.push(remediationEvent);
    this.emit('remediation_started', remediationEvent);
    
    let allActionsSuccessful = true;
    const executionResults = [];
    
    for (const action of pattern.remediation_actions) {
      try {
        const result = await this.executeRemediationAction(action);
        executionResults.push({ action: action.action_name, success: result.success, result });
        
        if (!result.success) {
          allActionsSuccessful = false;
          console.error(`❌ Remediation action failed: ${action.action_name}`);
          
          // Try rollback if available
          if (action.rollback_action) {
            console.log(`🔄 Attempting rollback for action: ${action.action_name}`);
            await this.executeRemediationAction(action.rollback_action);
          }
        } else {
          console.log(`✅ Remediation action successful: ${action.action_name}`);
        }
        
      } catch (error) {
        console.error(`💥 Remediation action error: ${action.action_name}`, error);
        allActionsSuccessful = false;
        executionResults.push({ 
          action: action.action_name, 
          success: false, 
          error: error instanceof Error ? error.message : 'Unknown error occurred'
        });
      }
    }
    
    // Update pattern success rate
    const successCount = executionResults.filter(r => r.success).length;
    pattern.success_rate = (pattern.success_rate * (pattern.detection_count - 1) + (successCount / executionResults.length)) / pattern.detection_count;
    
    // Create completion event
    const completionEvent: AutoHealingEvent = {
      event_id: `event_${Date.now()}_remediation_completed`,
      event_type: 'remediation_completed',
      component: pattern.component,
      severity: allActionsSuccessful ? 'low' : 'high',
      description: `Remediation ${allActionsSuccessful ? 'completed successfully' : 'failed'}`,
      failure_pattern: pattern,
      metrics_snapshot: healthResult.metrics,
      timestamp: new Date().toISOString(),
      success: allActionsSuccessful,
      metadata: { execution_results: executionResults }
    };
    
    this.autoHealingEvents.push(completionEvent);
    this.emit('remediation_completed', completionEvent);
    
    // Validate remediation success
    if (allActionsSuccessful) {
      setTimeout(async () => {
        await this.validateRemediationSuccess(pattern, healthResult);
      }, this.config.recovery_validation_timeout);
    } else {
      // Escalate if remediation failed
      await this.escalateFailure(healthResult, pattern);
    }
  }

  /**
   * Execute a single remediation action
   */
  private async executeRemediationAction(action: RemediationAction): Promise<{ success: boolean; result?: any; error?: string }> {
    console.log(`🔧 Executing remediation action: ${action.action_name}`);
    
    try {
      let result: any;
      
      switch (action.action_type) {
        case 'restart':
          result = await this.restartComponent(action.target_component, action.parameters);
          break;
        case 'reconfigure':
          result = await this.reconfigureComponent(action.target_component, action.parameters);
          break;
        case 'scale':
          result = await this.scaleComponent(action.target_component, action.parameters);
          break;
        case 'failover':
          result = await this.failoverComponent(action.target_component, action.parameters);
          break;
        case 'cleanup':
          result = await this.cleanupComponent(action.target_component, action.parameters);
          break;
        case 'optimize':
          result = await this.optimizeComponent(action.target_component, action.parameters);
          break;
        case 'notify':
          result = await this.notifyAdministrators(action.parameters);
          break;
        default:
          throw new Error(`Unknown remediation action type: ${action.action_type}`);
      }
      
      // Validate success criteria
      if (action.success_criteria.length > 0) {
        const validationResult = await this.validateActionSuccess(action);
        return { success: validationResult, result };
      }
      
      return { success: true, result };
      
    } catch (error) {
      console.error(`Remediation action failed: ${action.action_name}`, error);
      if (error instanceof Error) {
        return { success: false, error: error.message };
      }
      return { success: false, error: 'An unknown error occurred' };
    }
  }

  /**
   * Validate remediation success
   */
  private async validateRemediationSuccess(pattern: FailurePattern, originalHealthResult: HealthCheckResult): Promise<void> {
    console.log(`🔍 Validating remediation success for pattern: ${pattern.pattern_name}`);
    
    try {
      const newHealthResult = await this.performComponentHealthCheck(originalHealthResult.component);
      
      const isSuccessful = newHealthResult.status === 'healthy' || 
                          (newHealthResult.status === 'warning' && originalHealthResult.status === 'critical');
      
      if (isSuccessful) {
        console.log(`✅ Remediation validation successful for ${pattern.pattern_name}`);
        
        const event: AutoHealingEvent = {
          event_id: `event_${Date.now()}_recovery_completed`,
          event_type: 'recovery_completed',
          component: pattern.component,
          severity: 'low',
          description: `Recovery completed successfully for pattern: ${pattern.pattern_name}`,
          failure_pattern: pattern,
          metrics_snapshot: newHealthResult.metrics,
          timestamp: new Date().toISOString(),
          success: true,
          metadata: { validation_result: newHealthResult }
        };
        
        this.autoHealingEvents.push(event);
        this.emit('recovery_completed', event);
        
      } else {
        console.log(`❌ Remediation validation failed for ${pattern.pattern_name}`);
        await this.escalateFailure(newHealthResult, pattern);
      }
      
    } catch (error) {
      console.error(`Remediation validation error for ${pattern.pattern_name}:`, error);
      await this.escalateFailure(originalHealthResult, pattern);
    }
  }

  /**
   * Escalate failure to administrators
   */
  private async escalateFailure(healthResult: HealthCheckResult, pattern?: FailurePattern): Promise<void> {
    console.log(`🚨 Escalating failure for component: ${healthResult.component}`);
    
    const escalationEvent: AutoHealingEvent = {
      event_id: `event_${Date.now()}_escalation`,
      event_type: 'escalation_triggered',
      component: healthResult.component,
      severity: 'critical',
      description: `Manual intervention required for ${healthResult.component}`,
      failure_pattern: pattern,
      metrics_snapshot: healthResult.metrics,
      timestamp: new Date().toISOString(),
      success: false,
      metadata: { escalation_reason: 'auto_remediation_failed' }
    };
    
    this.autoHealingEvents.push(escalationEvent);
    this.emit('escalation_triggered', escalationEvent);
    
    // Send notifications
    await this.notifyAdministrators({
      subject: `Critical System Failure - ${healthResult.component}`,
      message: `Component ${healthResult.component} requires immediate manual intervention.`,
      severity: 'critical',
      health_result: healthResult,
      pattern: pattern
    });
  }

  /**
   * Perform predictive analysis
   */
  private async performPredictiveAnalysis(): Promise<void> {
    if (!this.config.predictive_analysis_enabled) return;
    
    try {
      // Analyze metric trends
      for (const [component, metrics] of Array.from(this.healthMetrics)) {
        for (const metric of metrics) {
          const trend = await this.analyzeMetricTrend(component, metric.metric_name);
          
          if (trend.prediction === 'degrading' && trend.confidence > 0.7) {
            console.log(`📈 Predictive analysis: ${component}.${metric.metric_name} trending towards failure`);
            
            // Create predictive event
            const event: AutoHealingEvent = {
              event_id: `event_${Date.now()}_predictive`,
              event_type: 'failure_detected',
              component,
              severity: 'medium',
              description: `Predictive analysis indicates potential failure in ${metric.metric_name}`,
              metrics_snapshot: [metric],
              timestamp: new Date().toISOString(),
              success: false,
              metadata: { 
                prediction_type: 'trend_analysis',
                trend: trend,
                is_predictive: true
              }
            };
            
            this.autoHealingEvents.push(event);
            this.emit('predictive_failure_detected', event);
            
            // Consider proactive remediation
            if (trend.confidence > 0.8) {
              await this.considerProactiveRemediation(component, metric);
            }
          }
        }
      }
      
    } catch (error) {
      console.error('Predictive analysis error:', error);
    }
  }

  /**
   * Analyze metric trend
   */
  private async analyzeMetricTrend(component: string, metricName: string): Promise<{
    prediction: 'improving' | 'stable' | 'degrading' | 'critical';
    confidence: number;
    estimated_time_to_failure?: number;
  }> {
    const historyKey = `${component}_${metricName}`;
    const history = this.metricHistory.get(historyKey) || [];
    
    if (history.length < 5) {
      return { prediction: 'stable', confidence: 0.1 };
    }
    
    // Simple trend analysis (in practice, would use more sophisticated ML)
    const recentValues = history.slice(-10).map(h => h.value);
    const slope = this.calculateTrendSlope(recentValues);
    const variance = this.calculateVariance(recentValues);
    
    let prediction: 'improving' | 'stable' | 'degrading' | 'critical';
    let confidence = 0.5;
    
    if (Math.abs(slope) < 0.01) {
      prediction = 'stable';
      confidence = 0.8 - variance;
    } else if (slope > 0.05) {
      prediction = 'degrading';
      confidence = Math.min(0.9, 0.5 + Math.abs(slope) * 10);
    } else if (slope < -0.05) {
      prediction = 'improving';
      confidence = Math.min(0.9, 0.5 + Math.abs(slope) * 10);
    } else {
      prediction = 'stable';
      confidence = 0.6;
    }
    
    // Estimate time to failure if degrading
    let estimatedTimeToFailure: number | undefined;
    if (prediction === 'degrading' && slope > 0) {
      const currentValue = recentValues[recentValues.length - 1];
      const metric = this.healthMetrics.get(component)?.find(m => m.metric_name === metricName);
      if (metric) {
        const timeToThreshold = (metric.threshold_critical - currentValue) / slope;
        estimatedTimeToFailure = timeToThreshold * this.config.metric_collection_interval;
      }
    }
    
    return {
      prediction,
      confidence: Math.max(0, Math.min(1, confidence)),
      estimated_time_to_failure: estimatedTimeToFailure
    };
  }

  /**
   * Calculate trend slope
   */
  private calculateTrendSlope(values: number[]): number {
    if (values.length < 2) return 0;
    
    const n = values.length;
    const sumX = (n * (n - 1)) / 2; // Sum of indices 0, 1, 2, ..., n-1
    const sumY = values.reduce((sum, val) => sum + val, 0);
    const sumXY = values.reduce((sum, val, index) => sum + (index * val), 0);
    const sumXX = (n * (n - 1) * (2 * n - 1)) / 6; // Sum of squares of indices
    
    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    return slope;
  }

  /**
   * Consider proactive remediation
   */
  private async considerProactiveRemediation(component: string, metric: HealthMetric): Promise<void> {
    console.log(`🔮 Considering proactive remediation for ${component}.${metric.metric_name}`);
    
    // Find applicable patterns for proactive remediation
    const applicablePatterns = Array.from(this.failurePatterns.values())
      .filter(pattern => 
        (pattern.component === component || pattern.component === 'all') &&
        pattern.detection_rules.metric_conditions.some(condition => 
          condition.metric_name === metric.metric_name
        )
      );
    
    if (applicablePatterns.length > 0) {
      // Select the most appropriate pattern
      const selectedPattern = applicablePatterns.reduce((best, current) => 
        current.success_rate > best.success_rate ? current : best
      );
      
      console.log(`🎯 Selected proactive remediation pattern: ${selectedPattern.pattern_name}`);
      
      // Execute low-risk remediation actions only
      const lowRiskActions = selectedPattern.remediation_actions.filter(action => 
        action.risk_level === 'low' || action.risk_level === 'medium'
      );
      
      if (lowRiskActions.length > 0) {
        for (const action of lowRiskActions) {
          await this.executeRemediationAction(action);
        }
      }
    }
  }

  // =============================================================================
  // 🔧 COMPONENT-SPECIFIC HEALTH CHECKS
  // =============================================================================

  private async checkAgentHealth(
    agentId: string,
    metrics: HealthMetric[],
    issues: HealthCheckResult['issues'],
    recommendations: string[]
  ): Promise<void> {
    // Check agent-specific health indicators
    const responseTimeMetric = metrics.find(m => m.metric_name === 'response_time');
    const accuracyMetric = metrics.find(m => m.metric_name === 'accuracy');
    
    if (responseTimeMetric && responseTimeMetric.current_value > 800) {
      recommendations.push(`Optimize ${agentId} response time`);
    }
    
    if (accuracyMetric && accuracyMetric.current_value < 0.8) {
      recommendations.push(`Review ${agentId} prediction accuracy`);
    }
  }

  private async checkCollaborationHealth(
    metrics: HealthMetric[],
    issues: HealthCheckResult['issues'],
    recommendations: string[]
  ): Promise<void> {
    const successRateMetric = metrics.find(m => m.metric_name === 'success_rate');
    const latencyMetric = metrics.find(m => m.metric_name === 'latency');
    
    if (successRateMetric && successRateMetric.current_value < 0.8) {
      recommendations.push('Review collaboration protocols');
    }
    
    if (latencyMetric && latencyMetric.current_value > 2000) {
      recommendations.push('Optimize collaboration performance');
    }
  }

  private async checkLearningHealth(
    metrics: HealthMetric[],
    issues: HealthCheckResult['issues'],
    recommendations: string[]
  ): Promise<void> {
    const learningRateMetric = metrics.find(m => m.metric_name === 'learning_rate');
    const performanceMetric = metrics.find(m => m.metric_name === 'model_performance');
    
    if (learningRateMetric && learningRateMetric.current_value < 0.03) {
      recommendations.push('Consider adjusting learning parameters');
    }
    
    if (performanceMetric && performanceMetric.current_value < 0.7) {
      recommendations.push('Review learning model effectiveness');
    }
  }

  private async checkMLAnalyticsHealth(
    metrics: HealthMetric[],
    issues: HealthCheckResult['issues'],
    recommendations: string[]
  ): Promise<void> {
    const detectionRateMetric = metrics.find(m => m.metric_name === 'pattern_detection_rate');
    const accuracyMetric = metrics.find(m => m.metric_name === 'anomaly_detection_accuracy');
    
    if (detectionRateMetric && detectionRateMetric.current_value < 0.1) {
      recommendations.push('Review pattern detection algorithms');
    }
    
    if (accuracyMetric && accuracyMetric.current_value < 0.8) {
      recommendations.push('Calibrate anomaly detection models');
    }
  }

  // =============================================================================
  // 🔧 REMEDIATION ACTION IMPLEMENTATIONS
  // =============================================================================

  private async restartComponent(component: string, parameters: Record<string, any>): Promise<any> {
    console.log(`🔄 Restarting component: ${component}`);
    
    // Simulate component restart
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return { action: 'restart', component, status: 'completed', timestamp: new Date().toISOString() };
  }

  private async reconfigureComponent(component: string, parameters: Record<string, any>): Promise<any> {
    console.log(`⚙️ Reconfiguring component: ${component}`);
    
    // Simulate component reconfiguration
    await new Promise(resolve => setTimeout(resolve, 500));
    
    return { action: 'reconfigure', component, parameters, status: 'completed', timestamp: new Date().toISOString() };
  }

  private async scaleComponent(component: string, parameters: Record<string, any>): Promise<any> {
    console.log(`📈 Scaling component: ${component}`);
    
    // Simulate component scaling
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    return { action: 'scale', component, parameters, status: 'completed', timestamp: new Date().toISOString() };
  }

  private async failoverComponent(component: string, parameters: Record<string, any>): Promise<any> {
    console.log(`🔀 Failing over component: ${component}`);
    
    // Simulate component failover
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    return { action: 'failover', component, parameters, status: 'completed', timestamp: new Date().toISOString() };
  }

  private async cleanupComponent(component: string, parameters: Record<string, any>): Promise<any> {
    console.log(`🧹 Cleaning up component: ${component}`);
    
    // Simulate component cleanup
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    return { action: 'cleanup', component, status: 'completed', timestamp: new Date().toISOString() };
  }

  private async optimizeComponent(component: string, parameters: Record<string, any>): Promise<any> {
    console.log(`⚡ Optimizing component: ${component}`);
    
    // Simulate component optimization
    await new Promise(resolve => setTimeout(resolve, 2500));
    
    return { action: 'optimize', component, parameters, status: 'completed', timestamp: new Date().toISOString() };
  }

  private async notifyAdministrators(parameters: Record<string, any>): Promise<any> {
    console.log(`📧 Notifying administrators:`, parameters.subject || 'System Alert');
    
    // Simulate notification sending
    for (const channel of this.config.notification_channels) {
      console.log(`📤 Sending notification via ${channel}`);
    }
    
    return { action: 'notify', channels: this.config.notification_channels, status: 'completed', timestamp: new Date().toISOString() };
  }

  // =============================================================================
  // 🔧 UTILITY METHODS
  // =============================================================================

  private evaluateMetricCondition(value: number, operator: string, threshold: number): boolean {
    switch (operator) {
      case '>':
        return value > threshold;
      case '<':
        return value < threshold;
      case '>=':
        return value >= threshold;
      case '<=':
        return value <= threshold;
      case '==':
        return Math.abs(value - threshold) < 0.001;
      case '!=':
        return Math.abs(value - threshold) >= 0.001;
      default:
        return false;
    }
  }

  private async evaluatePatternCondition(condition: any, result: HealthCheckResult): Promise<boolean> {
    // Simplified pattern condition evaluation
    switch (condition.pattern_type) {
      case 'sequence':
        return true; // Simplified
      case 'frequency':
        return true; // Simplified
      case 'correlation':
        return true; // Simplified
      case 'anomaly':
        return true; // Simplified
      default:
        return false;
    }
  }

  private async validateActionSuccess(action: RemediationAction): Promise<boolean> {
    // Wait for check delay
    await new Promise(resolve => setTimeout(resolve, action.success_criteria[0]?.check_delay || 1000));
    
    // Simplified validation - in practice would check actual metrics
    return Math.random() > 0.2; // 80% success rate
  }

  private setupDefaultFailurePatterns(): void {
    // High response time pattern
    this.failurePatterns.set('high_response_time', {
      pattern_id: 'high_response_time',
      pattern_name: 'High Response Time',
      component: 'all',
      failure_type: 'performance',
      detection_rules: {
        metric_conditions: [{
          metric_name: 'response_time',
          operator: '>',
          threshold: 800,
          duration: 30000
        }],
        pattern_conditions: []
      },
      confidence_threshold: 0.7,
      remediation_actions: [this.getRemediationAction('optimize_performance')!],
      escalation_rules: [this.getDefaultEscalationRule()],
      last_detected: '',
      detection_count: 0,
      success_rate: 0.8
    });
    
    // Low accuracy pattern
    this.failurePatterns.set('low_accuracy', {
      pattern_id: 'low_accuracy',
      pattern_name: 'Low Prediction Accuracy',
      component: 'all',
      failure_type: 'accuracy',
      detection_rules: {
        metric_conditions: [{
          metric_name: 'accuracy',
          operator: '<',
          threshold: 0.7,
          duration: 60000
        }],
        pattern_conditions: []
      },
      confidence_threshold: 0.8,
      remediation_actions: [this.getRemediationAction('retrain_model')!],
      escalation_rules: [this.getDefaultEscalationRule()],
      last_detected: '',
      detection_count: 0,
      success_rate: 0.75
    });
    
    // High memory usage pattern
    this.failurePatterns.set('high_memory_usage', {
      pattern_id: 'high_memory_usage',
      pattern_name: 'High Memory Usage',
      component: 'all',
      failure_type: 'resource',
      detection_rules: {
        metric_conditions: [{
          metric_name: 'memory_usage',
          operator: '>',
          threshold: 85,
          duration: 120000
        }],
        pattern_conditions: []
      },
      confidence_threshold: 0.9,
      remediation_actions: [this.getRemediationAction('cleanup_memory')!],
      escalation_rules: [this.getDefaultEscalationRule()],
      last_detected: '',
      detection_count: 0,
      success_rate: 0.9
    });
  }

  private setupDefaultRemediationActions(): void {
    // Optimize performance action
    this.remediationActions.set('optimize_performance', {
      action_id: 'optimize_performance',
      action_name: 'Optimize Performance',
      action_type: 'optimize',
      target_component: 'all',
      parameters: { optimization_type: 'performance' },
      execution_timeout: 30000,
      retry_count: 2,
      retry_delay: 5000,
      prerequisites: [],
      side_effects: ['temporary_performance_impact'],
      success_criteria: [{
        metric_name: 'response_time',
        expected_value: 500,
        tolerance: 100,
        check_delay: 10000
      }],
      risk_level: 'low'
    });
    
    // Retrain model action
    this.remediationActions.set('retrain_model', {
      action_id: 'retrain_model',
      action_name: 'Retrain Model',
      action_type: 'reconfigure',
      target_component: 'all',
      parameters: { retrain_type: 'incremental' },
      execution_timeout: 120000,
      retry_count: 1,
      retry_delay: 10000,
      prerequisites: [],
      side_effects: ['temporary_accuracy_reduction'],
      success_criteria: [{
        metric_name: 'accuracy',
        expected_value: 0.8,
        tolerance: 0.05,
        check_delay: 30000
      }],
      risk_level: 'medium'
    });
    
    // Cleanup memory action
    this.remediationActions.set('cleanup_memory', {
      action_id: 'cleanup_memory',
      action_name: 'Cleanup Memory',
      action_type: 'cleanup',
      target_component: 'all',
      parameters: { cleanup_type: 'memory' },
      execution_timeout: 15000,
      retry_count: 3,
      retry_delay: 2000,
      prerequisites: [],
      side_effects: [],
      success_criteria: [{
        metric_name: 'memory_usage',
        expected_value: 70,
        tolerance: 10,
        check_delay: 5000
      }],
      risk_level: 'low'
    });
    
    // Restart component action
    this.remediationActions.set('restart_component', {
      action_id: 'restart_component',
      action_name: 'Restart Component',
      action_type: 'restart',
      target_component: 'all',
      parameters: {},
      execution_timeout: 60000,
      retry_count: 1,
      retry_delay: 5000,
      prerequisites: [],
      side_effects: ['service_interruption'],
      success_criteria: [],
      risk_level: 'high'
    });
  }

  private setupDefaultRecoveryPlans(): void {
    // Performance degradation recovery plan
    this.recoveryPlans.set('performance_degradation', {
      plan_id: 'performance_degradation',
      failure_scenario: 'System performance degradation',
      affected_components: ['all'],
      recovery_steps: [
        {
          step_id: 'step_1',
          step_name: 'Optimize Performance',
          action: this.getRemediationAction('optimize_performance')!,
          dependencies: [],
          estimated_duration: 30000,
          success_probability: 0.8
        },
        {
          step_id: 'step_2',
          step_name: 'Cleanup Memory',
          action: this.getRemediationAction('cleanup_memory')!,
          dependencies: ['step_1'],
          estimated_duration: 15000,
          success_probability: 0.9
        }
      ],
      total_estimated_time: 45000,
      success_probability: 0.72,
      rollback_plan: null,
      validation_checks: [
        {
          check_name: 'Performance Check',
          check_function: 'validatePerformance',
          expected_result: { response_time: { max: 500 } }
        }
      ],
      created_at: new Date().toISOString(),
      last_updated: new Date().toISOString()
    });
  }

  private getRemediationAction(actionId: string): RemediationAction | undefined {
    return this.remediationActions.get(actionId);
  }

  private getDefaultEscalationRule(): EscalationRule {
    return {
      rule_id: 'default_escalation',
      trigger_conditions: [
        {
          condition_type: 'failure_count',
          threshold: 3,
          time_window: 300000 // 5 minutes
        }
      ],
      escalation_actions: [
        {
          action_type: 'notify_admin',
          parameters: { urgency: 'high' },
          delay: 0
        }
      ],
      priority: 'high'
    };
  }

  private initializeHealthMetrics(): void {
    const components = ['agatha', 'arthur', 'dash', 'collaboration', 'learning', 'ml_analytics'];
    
    for (const component of components) {
      this.healthMetrics.set(component, []);
      this.healthCheckHistory.set(component, []);
    }
  }

  private calculateVariance(values: number[]): number {
    if (values.length < 2) return 0;
    
    const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
    const squaredDiffs = values.map(val => Math.pow(val - mean, 2));
    const variance = squaredDiffs.reduce((sum, val) => sum + val, 0) / values.length;
    
    return variance;
  }

  // =============================================================================
  // 🔧 PUBLIC API METHODS
  // =============================================================================

  /**
   * Get current system health status
   */
  getSystemHealth(): {
    overall_status: 'healthy' | 'warning' | 'critical';
    component_health: Map<string, HealthCheckResult>;
    active_issues: number;
    active_recoveries: number;
  } {
    const componentHealth = new Map<string, HealthCheckResult>();
    let overallStatus: 'healthy' | 'warning' | 'critical' = 'healthy';
    let activeIssues = 0;
    
    for (const [component, history] of Array.from(this.healthCheckHistory)) {
      const latestResult = history[history.length - 1];
      if (latestResult) {
        componentHealth.set(component, latestResult);
        
        if (latestResult.status === 'critical') {
          overallStatus = 'critical';
          activeIssues += latestResult.issues.length;
        } else if (latestResult.status === 'warning' && overallStatus !== 'critical') {
          overallStatus = 'warning';
          activeIssues += latestResult.issues.length;
        }
      }
    }
    
    return {
      overall_status: overallStatus,
      component_health: componentHealth,
      active_issues: activeIssues,
      active_recoveries: this.activeRecoveries.size
    };
  }

  /**
   * Get auto-healing events
   */
  getAutoHealingEvents(limit: number = 50): AutoHealingEvent[] {
    return this.autoHealingEvents
      .slice(-limit)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  /**
   * Get health metrics for a component
   */
  getComponentMetrics(component: string): HealthMetric[] {
    return this.healthMetrics.get(component) || [];
  }

  /**
   * Get metric history
   */
  getMetricHistory(component: string, metricName: string): Array<{ timestamp: string; value: number }> {
    const historyKey = `${component}_${metricName}`;
    return this.metricHistory.get(historyKey) || [];
  }

  /**
   * Add custom failure pattern
   */
  addFailurePattern(pattern: FailurePattern): void {
    this.failurePatterns.set(pattern.pattern_id, pattern);
    console.log(`📋 Added failure pattern: ${pattern.pattern_name}`);
  }

  /**
   * Add custom remediation action
   */
  addRemediationAction(action: RemediationAction): void {
    this.remediationActions.set(action.action_id, action);
    console.log(`🔧 Added remediation action: ${action.action_name}`);
  }

  /**
   * Trigger manual remediation
   */
  async triggerManualRemediation(component: string, actionId: string): Promise<boolean> {
    const action = this.remediationActions.get(actionId);
    if (!action) {
      console.error(`Remediation action not found: ${actionId}`);
      return false;
    }
    
    console.log(`🔧 Triggering manual remediation: ${action.action_name} for ${component}`);
    
    try {
      const result = await this.executeRemediationAction(action);
      return result.success;
    } catch (error) {
      console.error(`Manual remediation failed:`, error);
      return false;
    }
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<AutoHealingConfig>): void {
    this.config = { ...this.config, ...newConfig };
    console.log(`⚙️ Auto-healing configuration updated`);
    
    // Restart timers if intervals changed
    if (newConfig.health_check_interval && this.isRunning) {
      if (this.healthCheckTimer) {
        clearInterval(this.healthCheckTimer);
        this.healthCheckTimer = setInterval(() => {
          this.performSystemHealthCheck();
        }, this.config.health_check_interval);
      }
    }
    
    if (newConfig.metric_collection_interval && this.isRunning) {
      if (this.metricCollectionTimer) {
        clearInterval(this.metricCollectionTimer);
        this.metricCollectionTimer = setInterval(() => {
          this.collectSystemMetrics();
        }, this.config.metric_collection_interval);
      }
    }
  }

  /**
   * Get system statistics
   */
  getSystemStatistics(): {
    uptime: number;
    total_health_checks: number;
    total_failures_detected: number;
    total_remediations_executed: number;
    success_rate: number;
    average_response_time: number;
  } {
    const totalHealthChecks = Array.from(this.healthCheckHistory.values())
      .reduce((sum, history) => sum + history.length, 0);
    
    const failureEvents = this.autoHealingEvents.filter(e => e.event_type === 'failure_detected');
    const remediationEvents = this.autoHealingEvents.filter(e => e.event_type === 'remediation_completed');
    const successfulRemediations = remediationEvents.filter(e => e.success);
    
    const successRate = remediationEvents.length > 0 ? 
      successfulRemediations.length / remediationEvents.length : 1.0;
    
    // Calculate average response time from recent health checks
    const recentHealthChecks = Array.from(this.healthCheckHistory.values())
      .flat()
      .slice(-100);
    
    const averageResponseTime = recentHealthChecks.length > 0 ?
      recentHealthChecks.reduce((sum, check) => sum + check.execution_time, 0) / recentHealthChecks.length : 0;
    
    return {
      uptime: this.isRunning ? Date.now() - (this.autoHealingEvents[0]?.timestamp ? new Date(this.autoHealingEvents[0].timestamp).getTime() : Date.now()) : 0,
      total_health_checks: totalHealthChecks,
      total_failures_detected: failureEvents.length,
      total_remediations_executed: remediationEvents.length,
      success_rate: successRate,
      average_response_time: averageResponseTime
    };
  }

  /**
   * Export system state for backup/analysis
   */
  exportSystemState(): {
    config: AutoHealingConfig;
    health_metrics: Record<string, HealthMetric[]>;
    failure_patterns: Record<string, FailurePattern>;
    remediation_actions: Record<string, RemediationAction>;
    events: AutoHealingEvent[];
    statistics: ReturnType<typeof AutoHealingSystem.prototype.getSystemStatistics>;
  } {
    return {
      config: this.config,
      health_metrics: Object.fromEntries(this.healthMetrics),
      failure_patterns: Object.fromEntries(this.failurePatterns),
      remediation_actions: Object.fromEntries(this.remediationActions),
      events: this.autoHealingEvents,
      statistics: this.getSystemStatistics()
    };
  }

  /**
   * Import system state from backup
   */
  importSystemState(state: ReturnType<typeof this.exportSystemState>): void {
    this.config = state.config;
    this.healthMetrics = new Map(Object.entries(state.health_metrics));
    this.failurePatterns = new Map(Object.entries(state.failure_patterns));
    this.remediationActions = new Map(Object.entries(state.remediation_actions));
    this.autoHealingEvents = state.events;
    
    console.log(`📥 Auto-healing system state imported`);
  }
}

// =============================================================================
// 🔧 FACTORY FUNCTIONS
// =============================================================================

/**
 * Create auto-healing system with default configuration
 */
export function createAutoHealingSystem(config?: Partial<AutoHealingConfig>): AutoHealingSystem {
  return new AutoHealingSystem(config);
}

/**
 * Create auto-healing system for development environment
 */
export function createDevelopmentAutoHealingSystem(): AutoHealingSystem {
  return new AutoHealingSystem({
    health_check_interval: 60000, // 1 minute
    metric_collection_interval: 30000, // 30 seconds
    failure_detection_sensitivity: 0.6,
    auto_remediation_enabled: true,
    max_concurrent_remediations: 2,
    escalation_timeout: 600000, // 10 minutes
    recovery_validation_timeout: 180000, // 3 minutes
    predictive_analysis_enabled: false,
    learning_enabled: true,
    notification_channels: ['console']
  });
}

/**
 * Create auto-healing system for production environment
 */
export function createProductionAutoHealingSystem(): AutoHealingSystem {
  return new AutoHealingSystem({
    health_check_interval: 30000, // 30 seconds
    metric_collection_interval: 10000, // 10 seconds
    failure_detection_sensitivity: 0.8,
    auto_remediation_enabled: true,
    max_concurrent_remediations: 5,
    escalation_timeout: 300000, // 5 minutes
    recovery_validation_timeout: 120000, // 2 minutes
    predictive_analysis_enabled: true,
    learning_enabled: true,
    notification_channels: ['console', 'email', 'slack']
  });
}

export default AutoHealingSystem;