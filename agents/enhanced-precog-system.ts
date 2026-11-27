#!/usr/bin/env node

/**
 * Enhanced Precognitive Agent System with Startup Initialization
 * Provides autonomous initialization, initial task assignment, and health monitoring
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { PrecogAgent, PrecogPrediction, EmbeddingVector, PrecogContext, PRECOG_AGENTS, GeminiEmbeddingEngine, PrecognitiveAgentSystem } from './precog-system.js';

// Enhanced interfaces for startup initialization
export interface PrecogInitialTask {
  id: string;
  agent_id: string;
  task_type: 'context_seeding' | 'pattern_learning' | 'trend_analysis' | 'workflow_optimization';
  description: string;
  context: string;
  priority: 'high' | 'medium' | 'low';
  estimated_duration_ms: number;
  success_criteria: string[];
}

export interface PrecogHealthMetrics {
  agent_id: string;
  status: 'healthy' | 'degraded' | 'offline';
  last_prediction_time: string;
  prediction_count: number;
  average_confidence: number;
  context_bank_size: number;
  error_count: number;
  response_time_ms: number;
}

export interface PrecogStartupConfig {
  enable_initial_tasks: boolean;
  context_seeding_enabled: boolean;
  health_monitoring_enabled: boolean;
  startup_timeout_ms: number;
  initial_context_sources: string[];
  performance_thresholds: {
    min_confidence: number;
    max_response_time_ms: number;
    max_error_rate: number;
  };
}

/**
 * Enhanced Precognitive Agent System with startup initialization capabilities
 */
export class EnhancedPrecognitiveAgentSystem extends PrecognitiveAgentSystem {
  private healthMetrics: Map<string, PrecogHealthMetrics> = new Map();
  private initialTasks: PrecogInitialTask[] = [];
  private startupConfig: PrecogStartupConfig;
  private isInitialized: boolean = false;
  private startupStartTime: number = 0;
  protected contextBank: Map<string, any> = new Map();

  constructor(geminiApiKey: string, config?: Partial<PrecogStartupConfig>) {
    super(geminiApiKey);
    
    this.startupConfig = {
      enable_initial_tasks: true,
      context_seeding_enabled: true,
      health_monitoring_enabled: true,
      startup_timeout_ms: 30000,
      initial_context_sources: ['project_analysis', 'workflow_patterns', 'technology_trends'],
      performance_thresholds: {
        min_confidence: 0.6,
        max_response_time_ms: 5000,
        max_error_rate: 0.1
      },
      ...config
    };

    this.initializeHealthMetrics();
  }

  /**
   * Initialize health metrics for all agents
   */
  private initializeHealthMetrics(): void {
    Object.keys(PRECOG_AGENTS).forEach(agentId => {
      this.healthMetrics.set(agentId, {
        agent_id: agentId,
        status: 'offline',
        last_prediction_time: new Date().toISOString(),
        prediction_count: 0,
        average_confidence: 0,
        context_bank_size: 0,
        error_count: 0,
        response_time_ms: 0
      });
    });
  }

  /**
   * Enhanced startup initialization with initial tasks
   */
  async startupInitialization(context?: PrecogContext): Promise<void> {
    this.startupStartTime = Date.now();
    console.log('🚀 Starting Enhanced Precognitive Agent System initialization...');

    try {
      // Step 1: Basic system initialization
      if (context) {
        await super.initializePrecogSystem(context);
      }

      // Step 2: Generate and execute initial tasks
      if (this.startupConfig.enable_initial_tasks) {
        await this.generateInitialTasks();
        await this.executeInitialTasks();
      }

      // Step 3: Seed context banks with initial data
      if (this.startupConfig.context_seeding_enabled) {
        await this.seedContextBanks();
      }

      // Step 4: Perform initial health check
      if (this.startupConfig.health_monitoring_enabled) {
        await this.performHealthCheck();
      }

      this.isInitialized = true;
      const initTime = Date.now() - this.startupStartTime;
      console.log(`✅ Enhanced Precog system initialized successfully in ${initTime}ms`);
      console.log(`📊 System status: ${this.getSystemHealthSummary()}`);

    } catch (error) {
      console.error('❌ Enhanced Precog system initialization failed:', error);
      throw error;
    }
  }

  /**
   * Generate initial tasks for each precog agent
   */
  private async generateInitialTasks(): Promise<void> {
    console.log('📋 Generating initial tasks for precog agents...');

    // Agatha - Pattern Recognition Tasks
    this.initialTasks.push({
      id: 'agatha-pattern-seed',
      agent_id: 'agatha',
      task_type: 'pattern_learning',
      description: 'Analyze common software architecture patterns and establish baseline knowledge',
      context: 'software architecture patterns microservices monolith event-driven design patterns SOLID principles',
      priority: 'high',
      estimated_duration_ms: 5000,
      success_criteria: ['Pattern embeddings generated', 'Baseline confidence established', 'Context bank populated']
    });

    // Arthur - Workflow Optimization Tasks
    this.initialTasks.push({
      id: 'arthur-workflow-seed',
      agent_id: 'arthur',
      task_type: 'workflow_optimization',
      description: 'Learn common development workflow patterns and optimization opportunities',
      context: 'development workflow git branching CI/CD testing deployment automation code review',
      priority: 'high',
      estimated_duration_ms: 4000,
      success_criteria: ['Workflow patterns identified', 'Optimization opportunities mapped', 'Efficiency metrics established']
    });

    // Dash - Technology Trend Tasks
    this.initialTasks.push({
      id: 'dash-trend-seed',
      agent_id: 'dash',
      task_type: 'trend_analysis',
      description: 'Establish baseline knowledge of current technology trends and adoption patterns',
      context: 'AI machine learning kubernetes serverless edge computing webassembly rust typescript react next.js tailwind',
      priority: 'medium',
      estimated_duration_ms: 6000,
      success_criteria: ['Trend keywords mapped', 'Adoption patterns identified', 'Future predictions calibrated']
    });

    console.log(`📝 Generated ${this.initialTasks.length} initial tasks`);
  }

  /**
   * Execute initial tasks for all agents
   */
  private async executeInitialTasks(): Promise<void> {
    console.log('⚡ Executing initial tasks...');

    const taskPromises = this.initialTasks.map(async (task) => {
      const startTime = Date.now();
      try {
        console.log(`🔄 Executing task: ${task.description}`);
        
        // Generate predictions for the initial context
        const predictions = await super.generatePrecogPredictions(task.context);
        
        // Update health metrics
        const metrics = this.healthMetrics.get(task.agent_id);
        if (metrics) {
          metrics.status = 'healthy';
          metrics.last_prediction_time = new Date().toISOString();
          metrics.prediction_count += predictions.length;
          metrics.response_time_ms = Date.now() - startTime;
          
          if (predictions.length > 0) {
            const avgConfidence = predictions.reduce((sum: number, p: any) => sum + p.confidence, 0) / predictions.length;
            metrics.average_confidence = avgConfidence;
          }
        }

        console.log(`✅ Task completed: ${task.id} (${Date.now() - startTime}ms)`);
        return { task, success: true, predictions };
      } catch (error) {
        console.error(`❌ Task failed: ${task.id}`, error);
        
        // Update error metrics
        const metrics = this.healthMetrics.get(task.agent_id);
        if (metrics) {
          metrics.error_count++;
          metrics.status = 'degraded';
        }
        
        return { task, success: false, error };
      }
    });

    const results = await Promise.allSettled(taskPromises);
    const successCount = results.filter(r => r.status === 'fulfilled').length;
    console.log(`📊 Initial tasks completed: ${successCount}/${this.initialTasks.length} successful`);
  }

  /**
   * Seed context banks with initial knowledge
   */
  private async seedContextBanks(): Promise<void> {
    console.log('🌱 Seeding context banks with initial knowledge...');

    const seedData = {
      'architectural_patterns': [
        'Microservices architecture with API gateway pattern',
        'Event-driven architecture with message queues',
        'Layered architecture with separation of concerns',
        'Hexagonal architecture with ports and adapters',
        'CQRS pattern with event sourcing'
      ],
      'development_workflows': [
        'Git flow with feature branches and pull requests',
        'Continuous integration with automated testing',
        'Continuous deployment with blue-green deployments',
        'Code review process with pair programming',
        'Agile development with sprint planning'
      ],
      'technology_trends': [
        'AI and machine learning integration in applications',
        'Serverless computing and Function-as-a-Service',
        'Container orchestration with Kubernetes',
        'Edge computing and distributed systems',
        'WebAssembly for high-performance web applications'
      ]
    };

    for (const [category, texts] of Object.entries(seedData)) {
      await this.addContext(category, texts);
      console.log(`📚 Seeded ${texts.length} items in ${category}`);
    }
  }

  /**
   * Perform comprehensive health check
   */
  async performHealthCheck(): Promise<void> {
    console.log('🏥 Performing health check...');

    for (const [agentId, metrics] of Array.from(this.healthMetrics.entries())) {
      const agent = PRECOG_AGENTS[agentId];
      if (!agent) continue;

      // Check if agent is responsive
      const testContext = 'health check test context';
      const startTime = Date.now();
      
      try {
        const predictions = await super.generatePrecogPredictions(testContext);
        const responseTime = Date.now() - startTime;
        
        metrics.response_time_ms = responseTime;
        metrics.context_bank_size = this.getContextBankSize();
        
        // Determine health status
        if (responseTime > this.startupConfig.performance_thresholds.max_response_time_ms) {
          metrics.status = 'degraded';
        } else if (metrics.error_count / Math.max(metrics.prediction_count, 1) > this.startupConfig.performance_thresholds.max_error_rate) {
          metrics.status = 'degraded';
        } else {
          metrics.status = 'healthy';
        }
        
      } catch (error) {
        metrics.status = 'offline';
        metrics.error_count++;
        console.error(`❌ Health check failed for agent ${agentId}:`, error);
      }
    }
  }

  /**
   * Get system health summary
   */
  getSystemHealthSummary(): string {
    const healthyCount = Array.from(this.healthMetrics.values()).filter(m => m.status === 'healthy').length;
    const totalCount = this.healthMetrics.size;
    const contextBanks = this.getContextBankSize();
    
    return `${healthyCount}/${totalCount} agents healthy, ${contextBanks} context banks active`;
  }

  /**
   * Get detailed health metrics
   */
  getHealthMetrics(): PrecogHealthMetrics[] {
    return Array.from(this.healthMetrics.values());
  }

  /**
   * Get context bank size
   */
  private getContextBankSize(): number {
    return Array.from(this.contextBank.keys()).length;
  }

  /**
   * Check if system is initialized
   */
  isSystemInitialized(): boolean {
    return this.isInitialized;
  }

  /**
   * Get startup configuration
   */
  getStartupConfig(): PrecogStartupConfig {
    return { ...this.startupConfig };
  }

  /**
   * Update startup configuration
   */
  updateStartupConfig(config: Partial<PrecogStartupConfig>): void {
    this.startupConfig = { ...this.startupConfig, ...config };
  }
}

/**
 * Initialize enhanced precog system for MCP integration with startup tasks
 */
export async function initializeEnhancedPrecogSystem(
  geminiApiKey: string, 
  initialContext?: PrecogContext,
  config?: Partial<PrecogStartupConfig>
): Promise<EnhancedPrecognitiveAgentSystem> {
  const enhancedPrecogSystem = new EnhancedPrecognitiveAgentSystem(geminiApiKey, config);
  
  await enhancedPrecogSystem.startupInitialization(initialContext);
  
  return enhancedPrecogSystem;
}

/**
 * Create default startup context for enhanced precog system
 */
export function createDefaultStartupContext(): PrecogContext {
  return {
    session_history: [
      'System startup initialization',
      'Precognitive agents activation',
      'Context banks preparation',
      'Initial task generation',
      'Health monitoring setup'
    ],
    user_patterns: [],
    project_context: [
      {
        text: 'Cognitive Architect System',
        vector: [],
        metadata: { type: 'system_component' },
        timestamp: new Date().toISOString()
      },
      {
        text: 'Precognitive Agent Framework',
        vector: [],
        metadata: { type: 'framework' },
        timestamp: new Date().toISOString()
      },
      {
        text: 'Enhanced Tool Orchestration',
        vector: [],
        metadata: { type: 'capability' },
        timestamp: new Date().toISOString()
      },
      {
        text: 'Autonomous Code Generation',
        vector: [],
        metadata: { type: 'feature' },
        timestamp: new Date().toISOString()
      },
      {
        text: 'Intelligent System Architecture',
        vector: [],
        metadata: { type: 'architecture' },
        timestamp: new Date().toISOString()
      }
    ],
    recent_actions: [
      'startup_initialization',
      'agent_activation',
      'context_seeding',
      'health_check'
    ],
    workspace_state: {
      system_type: 'cognitive_architect',
      initialization_mode: 'enhanced_startup',
      timestamp: new Date().toISOString()
    }
  };
}

export default EnhancedPrecognitiveAgentSystem;