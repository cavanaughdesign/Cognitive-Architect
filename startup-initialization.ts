#!/usr/bin/env node

/**
 * Startup Initialization Module for Cognitive Architect
 * Handles enhanced precog system initialization and integration
 */

import { EnhancedPrecognitiveAgentSystem, initializeEnhancedPrecogSystem, createDefaultStartupContext, PrecogStartupConfig } from './agents/enhanced-precog-system.js';
import { MinorityReportGenerator } from './agents/minority-report.js';
import { initializePrecogSystem } from './agents/precog-system.js';
import { TodoService } from './src/utils/TodoService.js';
import { PersistentKnowledgeBase, globalKnowledgeBase } from './knowledge/KnowledgeBase.js';
import { setMinorityReportDependencies } from './tools/tool_wrappers.js';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

export interface StartupConfig {
  enableEnhancedPrecogs: boolean;
  enableLegacyPrecogs: boolean;
  enableMinorityReport: boolean;
  geminiApiKey?: string;
  precogConfig?: Partial<PrecogStartupConfig>;
  startupTimeout: number;
  healthCheckInterval: number;
  enableTodoFeature: boolean;
}

export interface StartupResult {
  success: boolean;
  enhancedPrecogSystem?: EnhancedPrecognitiveAgentSystem;
  legacyPrecogSystem?: any;
  minorityReportGenerator?: MinorityReportGenerator;
  todoService?: TodoService;
  knowledgeBase?: PersistentKnowledgeBase;
  healthMetrics?: any[];
  initializationTime: number;
  errors: string[];
}

/**
 * Startup Initialization Manager
 */
export class StartupInitializationManager {
  private config: StartupConfig;
  private enhancedPrecogSystem?: EnhancedPrecognitiveAgentSystem;
  private legacyPrecogSystem?: any;
  private minorityReportGenerator?: MinorityReportGenerator;
  private todoService?: TodoService;
  private healthCheckTimer?: NodeJS.Timeout;
  private isInitialized: boolean = false;

  constructor(config?: Partial<StartupConfig>) {
    this.config = {
      enableEnhancedPrecogs: true,
      enableLegacyPrecogs: false,
      enableMinorityReport: true,
      geminiApiKey: process.env.GEMINI_API_KEY,
      startupTimeout: 60000, // 60 seconds
      healthCheckInterval: 300000, // 5 minutes
      enableTodoFeature: true,
      precogConfig: {
        enable_initial_tasks: true,
        context_seeding_enabled: true,
        health_monitoring_enabled: true,
        startup_timeout_ms: 30000,
        initial_context_sources: ['project_analysis', 'workflow_patterns', 'technology_trends'],
        performance_thresholds: {
          min_confidence: 0.6,
          max_response_time_ms: 5000,
          max_error_rate: 0.1
        }
      },
      ...config
    };
  }

  /**
   * Initialize all systems with timeout and error handling
   */
  async initialize(): Promise<StartupResult> {
    const startTime = Date.now();
    const errors: string[] = [];
    
    console.log('🚀 Starting Cognitive Architect system initialization...');
    console.log(`📋 Configuration: Enhanced=${this.config.enableEnhancedPrecogs}, Legacy=${this.config.enableLegacyPrecogs}, MinorityReport=${this.config.enableMinorityReport}`);

    try {
      // Validate API key
      if (!this.config.geminiApiKey) {
        const error = 'GEMINI_API_KEY not found in environment variables';
        errors.push(error);
        console.warn(`⚠️ ${error}`);
      }

      // Initialize systems with timeout
      const initPromise = this.initializeSystems();
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Initialization timeout')), this.config.startupTimeout);
      });

      await Promise.race([initPromise, timeoutPromise]);

      // Start health monitoring
      if (this.config.precogConfig?.health_monitoring_enabled) {
        this.startHealthMonitoring();
      }

      this.isInitialized = true;
      const initTime = Date.now() - startTime;
      
      console.log(`✅ Cognitive Architect system initialized successfully in ${initTime}ms`);
      console.log(`📊 Systems active: Enhanced Precogs=${!!this.enhancedPrecogSystem}, Legacy Precogs=${!!this.legacyPrecogSystem}, Minority Report=${!!this.minorityReportGenerator}`);

      return {
        success: true,
        enhancedPrecogSystem: this.enhancedPrecogSystem,
        legacyPrecogSystem: this.legacyPrecogSystem,
        minorityReportGenerator: this.minorityReportGenerator,
        todoService: this.todoService,
        knowledgeBase: this.getKnowledgeBase(),
        healthMetrics: this.getHealthMetrics(),
        initializationTime: initTime,
        errors
      };

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown initialization error';
      errors.push(errorMsg);
      console.error('❌ System initialization failed:', error);

      return {
        success: false,
        initializationTime: Date.now() - startTime,
        errors
      };
    }
  }

  /**
   * Initialize individual systems
   */
  private async initializeSystems(): Promise<void> {
    const initPromises: Promise<void>[] = [];

    // Initialize Enhanced Precog System
    if (this.config.enableEnhancedPrecogs && this.config.geminiApiKey) {
      initPromises.push(this.initializeEnhancedPrecogs());
    }

    // Initialize Legacy Precog System (if needed for compatibility)
    if (this.config.enableLegacyPrecogs && this.config.geminiApiKey) {
      initPromises.push(this.initializeLegacyPrecogs());
    }

    // Initialize Minority Report Generator
    if (this.config.enableMinorityReport && this.config.geminiApiKey) {
      initPromises.push(this.initializeMinorityReport());
    }

    // Initialize Todo Feature
    if (this.config.enableTodoFeature) {
      initPromises.push(this.initializeTodoFeature());
    }

    // Wait for all systems to initialize
    await Promise.allSettled(initPromises);
  }

  /**
   * Initialize Todo Feature
   */
  private async initializeTodoFeature(): Promise<void> {
    try {
      console.log('📝 Initializing Todo Feature...');
      this.todoService = new TodoService();
      console.log('✅ Todo Feature initialized');
    } catch (error) {
      console.error('❌ Failed to initialize Todo Feature:', error);
      throw error;
    }
  }

  /**
   * Initialize Enhanced Precognitive Agent System
   */
  private async initializeEnhancedPrecogs(): Promise<void> {
    try {
      console.log('🧠 Initializing Enhanced Precognitive Agent System...');
      
      const defaultContext = createDefaultStartupContext();
      this.enhancedPrecogSystem = await initializeEnhancedPrecogSystem(
        this.config.geminiApiKey!,
        defaultContext,
        this.config.precogConfig
      );
      
      console.log('✅ Enhanced Precognitive Agent System initialized');
    } catch (error) {
      console.error('❌ Failed to initialize Enhanced Precognitive Agent System:', error);
      throw error;
    }
  }

  /**
   * Initialize Legacy Precog System (for backward compatibility)
   */
  private async initializeLegacyPrecogs(): Promise<void> {
    try {
      console.log('🔄 Initializing Legacy Precog System...');
      
      const defaultContext = createDefaultStartupContext();
      this.legacyPrecogSystem = await initializePrecogSystem(
        this.config.geminiApiKey!,
        defaultContext
      );
      
      console.log('✅ Legacy Precog System initialized');
    } catch (error) {
      console.error('❌ Failed to initialize Legacy Precog System:', error);
      throw error;
    }
  }

  /**
   * Initialize Minority Report Generator
   */
  private async initializeMinorityReport(): Promise<void> {
    try {
      console.log('📊 Initializing Minority Report Generator...');
      
      this.minorityReportGenerator = new MinorityReportGenerator(this.config.geminiApiKey!);
      
      // Initialize minority report dependencies
      setMinorityReportDependencies(this.minorityReportGenerator, true);
      
      console.log('✅ Minority Report Generator initialized');
    } catch (error) {
      console.error('❌ Failed to initialize Minority Report Generator:', error);
      throw error;
    }
  }

  /**
   * Start health monitoring for all systems
   */
  private startHealthMonitoring(): void {
    console.log(`🏥 Starting health monitoring (interval: ${this.config.healthCheckInterval}ms)`);
    
    this.healthCheckTimer = setInterval(async () => {
      await this.performHealthCheck();
    }, this.config.healthCheckInterval);
  }

  /**
   * Perform health check on all systems
   */
  async performHealthCheck(): Promise<void> {
    console.log('🔍 Performing system health check...');
    
    try {
      // Check Enhanced Precog System
      if (this.enhancedPrecogSystem) {
        await this.enhancedPrecogSystem.performHealthCheck();
        const healthSummary = this.enhancedPrecogSystem.getSystemHealthSummary();
        console.log(`🧠 Enhanced Precogs: ${healthSummary}`);
      }

      // Check Legacy Precog System
      if (this.legacyPrecogSystem && typeof this.legacyPrecogSystem.getSystemStatus === 'function') {
        const status = this.legacyPrecogSystem.getSystemStatus();
        console.log(`🔄 Legacy Precogs: ${status}`);
      }

      // Check Minority Report Generator
      if (this.minorityReportGenerator) {
        console.log('📊 Minority Report Generator: Active');
      }

    } catch (error) {
      console.error('❌ Health check failed:', error);
    }
  }

  /**
   * Get health metrics from all systems
   */
  getHealthMetrics(): any[] {
    const metrics: any[] = [];

    if (this.enhancedPrecogSystem) {
      metrics.push({
        system: 'enhanced_precogs',
        metrics: this.enhancedPrecogSystem.getHealthMetrics(),
        summary: this.enhancedPrecogSystem.getSystemHealthSummary()
      });
    }

    if (this.legacyPrecogSystem) {
      metrics.push({
        system: 'legacy_precogs',
        status: 'active'
      });
    }

    if (this.minorityReportGenerator) {
      metrics.push({
        system: 'minority_report',
        status: 'active'
      });
    }

    return metrics;
  }

  /**
   * Get system status
   */
  getSystemStatus(): {
    initialized: boolean;
    systems: {
      enhancedPrecogs: boolean;
      legacyPrecogs: boolean;
      minorityReport: boolean;
    };
    healthMetrics: any[];
  } {
    return {
      initialized: this.isInitialized,
      systems: {
        enhancedPrecogs: !!this.enhancedPrecogSystem,
        legacyPrecogs: !!this.legacyPrecogSystem,
        minorityReport: !!this.minorityReportGenerator
      },
      healthMetrics: this.getHealthMetrics()
    };
  }

  /**
   * Get enhanced precog system instance
   */
  getEnhancedPrecogSystem(): EnhancedPrecognitiveAgentSystem | undefined {
    return this.enhancedPrecogSystem;
  }

  /**
   * Get legacy precog system instance
   */
  getLegacyPrecogSystem(): any {
    return this.legacyPrecogSystem;
  }

  /**
   * Get minority report generator instance
   */
  getMinorityReportGenerator(): MinorityReportGenerator | undefined {
    return this.minorityReportGenerator;
  }

  getKnowledgeBase(): PersistentKnowledgeBase {
    return globalKnowledgeBase;
  }

  /**
   * Get TodoService instance
   */
  getTodoService(): TodoService | undefined {
    return this.todoService;
  }

  /**
   * Shutdown all systems and cleanup
   */
  async shutdown(): Promise<void> {
    console.log('🛑 Shutting down Cognitive Architect systems...');
    
    if (this.healthCheckTimer) {
      clearInterval(this.healthCheckTimer);
    }

    // Perform any necessary cleanup
    this.isInitialized = false;
    console.log('✅ Systems shutdown complete');
  }
}

/**
 * Global startup initialization function
 */
export async function initializeCognitiveArchitect(config?: Partial<StartupConfig>): Promise<StartupResult> {
  const manager = new StartupInitializationManager(config);
  return await manager.initialize();
}

/**
 * Create startup manager instance
 */
export function createStartupManager(config?: Partial<StartupConfig>): StartupInitializationManager {
  return new StartupInitializationManager(config);
}

export default StartupInitializationManager;