import { LoadBalancingStrategy } from '../orchestration/MCPOrchestrator.js';
import { LogLevel } from '../utils/Logger.js';

/**
 * Configuration interfaces for MCP Orchestration System
 */

export interface MCPServerConfig {
  id: string;
  name: string;
  url: string;
  capabilities: string[];
  maxLoad?: number;
  timeout?: number;
  retryAttempts?: number;
  healthCheckInterval?: number;
  metadata?: Record<string, any>;
  authentication?: {
    type: 'bearer' | 'basic' | 'api-key' | 'none';
    credentials?: {
      token?: string;
      username?: string;
      password?: string;
      apiKey?: string;
    };
  };
}

export interface LoadBalancerConfig {
  strategy: LoadBalancingStrategy;
  healthCheckInterval: number;
  unhealthyThreshold: number;
  degradedThreshold: number;
  adaptiveMLConfig?: {
    learningRate: number;
    featureWeights: {
      responseTime: number;
      successRate: number;
      currentLoad: number;
      errorRate: number;
    };
    trainingInterval: number;
    minSamplesForPrediction: number;
  };
}

export interface FailoverConfig {
  maxRetries: number;
  retryDelay: number;
  exponentialBackoff: boolean;
  circuitBreakerConfig: {
    failureThreshold: number;
    recoveryTimeout: number;
    halfOpenMaxCalls: number;
  };
  fallbackServers?: string[];
}

export interface PerformanceConfig {
  retentionPeriod: number;
  aggregationInterval: number;
  enableRealTimeAlerts: boolean;
  alertThresholds: {
    responseTime: number;
    errorRate: number;
    memoryUsage: number;
    cpuUsage: number;
    diskUsage?: number;
    networkLatency?: number;
  };
  metricsExport?: {
    enabled: boolean;
    endpoint?: string;
    interval?: number;
    format?: 'prometheus' | 'json' | 'csv';
  };
}

export interface LoggingConfig {
  level: LogLevel;
  enableConsole: boolean;
  enableFile: boolean;
  enableStructured: boolean;
  filePath?: string;
  maxFileSize?: number;
  maxFiles?: number;
  enableRemoteLogging?: boolean;
  remoteEndpoint?: string;
  sensitiveFields?: string[];
}

export interface SecurityConfig {
  enableTLS: boolean;
  tlsConfig?: {
    cert?: string;
    key?: string;
    ca?: string;
    rejectUnauthorized?: boolean;
  };
  enableRateLimit: boolean;
  rateLimitConfig?: {
    windowMs: number;
    maxRequests: number;
    skipSuccessfulRequests?: boolean;
  };
  enableRequestValidation: boolean;
  allowedOrigins?: string[];
  enableAuditLog: boolean;
}

export interface MCPOrchestratorConfig {
  servers: MCPServerConfig[];
  loadBalancer: LoadBalancerConfig;
  failover: FailoverConfig;
  performance: PerformanceConfig;
  logging: LoggingConfig;
  security: SecurityConfig;
  environment: 'development' | 'staging' | 'production';
  enableDebugMode: boolean;
  gracefulShutdownTimeout: number;
}

/**
 * Default configuration values
 */
export const DEFAULT_MCP_CONFIG: MCPOrchestratorConfig = {
  servers: [],
  loadBalancer: {
    strategy: 'adaptive-ml',
    healthCheckInterval: 30000, // 30 seconds
    unhealthyThreshold: 3,
    degradedThreshold: 2,
    adaptiveMLConfig: {
      learningRate: 0.01,
      featureWeights: {
        responseTime: 0.3,
        successRate: 0.4,
        currentLoad: 0.2,
        errorRate: 0.1
      },
      trainingInterval: 60000, // 1 minute
      minSamplesForPrediction: 10
    }
  },
  failover: {
    maxRetries: 3,
    retryDelay: 1000, // 1 second
    exponentialBackoff: true,
    circuitBreakerConfig: {
      failureThreshold: 5,
      recoveryTimeout: 60000, // 1 minute
      halfOpenMaxCalls: 3
    }
  },
  performance: {
    retentionPeriod: 3600000, // 1 hour
    aggregationInterval: 30000, // 30 seconds
    enableRealTimeAlerts: true,
    alertThresholds: {
      responseTime: 3000, // 3 seconds
      errorRate: 0.05, // 5%
      memoryUsage: 0.8, // 80%
      cpuUsage: 0.8, // 80%
      diskUsage: 0.9, // 90%
      networkLatency: 1000 // 1 second
    },
    metricsExport: {
      enabled: false,
      interval: 60000, // 1 minute
      format: 'json'
    }
  },
  logging: {
    level: LogLevel.INFO,
    enableConsole: true,
    enableFile: true,
    enableStructured: true,
    maxFileSize: 10 * 1024 * 1024, // 10MB
    maxFiles: 5,
    enableRemoteLogging: false,
    sensitiveFields: ['password', 'token', 'apiKey', 'credentials']
  },
  security: {
    enableTLS: false,
    enableRateLimit: true,
    rateLimitConfig: {
      windowMs: 60000, // 1 minute
      maxRequests: 1000,
      skipSuccessfulRequests: false
    },
    enableRequestValidation: true,
    allowedOrigins: ['*'],
    enableAuditLog: true
  },
  environment: 'development',
  enableDebugMode: false,
  gracefulShutdownTimeout: 30000 // 30 seconds
};

/**
 * Environment-specific configuration presets
 */
export const ENVIRONMENT_CONFIGS: Record<string, Partial<MCPOrchestratorConfig>> = {
  development: {
    logging: {
      level: LogLevel.DEBUG,
      enableConsole: true,
      enableFile: false,
      enableStructured: false
    },
    security: {
      enableTLS: false,
      enableRateLimit: false,
      enableRequestValidation: false,
      enableAuditLog: false
    },
    enableDebugMode: true,
    performance: {
      retentionPeriod: 600000, // 10 minutes
      aggregationInterval: 10000, // 10 seconds
      enableRealTimeAlerts: false,
      alertThresholds: {
        responseTime: 5000, // 5 seconds for dev
        errorRate: 0.1, // 10% for dev
        memoryUsage: 0.9, // 90%
        cpuUsage: 0.9 // 90%
      }
    }
  },
  staging: {
    logging: {
      level: LogLevel.INFO,
      enableConsole: true,
      enableFile: true,
      enableStructured: true
    },
    security: {
      enableTLS: true,
      enableRateLimit: true,
      enableRequestValidation: true,
      enableAuditLog: true
    },
    enableDebugMode: false,
    performance: {
      retentionPeriod: 1800000, // 30 minutes
      aggregationInterval: 20000, // 20 seconds
      enableRealTimeAlerts: true,
      alertThresholds: {
        responseTime: 4000, // 4 seconds for staging
        errorRate: 0.08, // 8%
        memoryUsage: 0.85, // 85%
        cpuUsage: 0.85 // 85%
      }
    }
  },
  production: {
    logging: {
      level: LogLevel.WARN,
      enableConsole: false,
      enableFile: true,
      enableStructured: true,
      enableRemoteLogging: true
    },
    security: {
      enableTLS: true,
      enableRateLimit: true,
      enableRequestValidation: true,
      enableAuditLog: true,
      tlsConfig: {
        rejectUnauthorized: true
      }
    },
    enableDebugMode: false,
    performance: {
      retentionPeriod: 7200000, // 2 hours
      aggregationInterval: 60000, // 1 minute
      enableRealTimeAlerts: true,
      alertThresholds: {
        responseTime: 2000, // 2 seconds for production
        errorRate: 0.02, // 2%
        memoryUsage: 0.8, // 80%
        cpuUsage: 0.8 // 80%
      },
      metricsExport: {
        enabled: true,
        interval: 300000, // 5 minutes
        format: 'prometheus'
      }
    },
    loadBalancer: {
      strategy: 'adaptive-ml',
      healthCheckInterval: 15000, // 15 seconds
      unhealthyThreshold: 2,
      degradedThreshold: 1
    }
  }
};

/**
 * Configuration manager class
 */
export class MCPConfigManager {
  private config: MCPOrchestratorConfig;
  private configPath?: string;
  private watchers: Array<(config: MCPOrchestratorConfig) => void> = [];

  constructor(initialConfig?: Partial<MCPOrchestratorConfig>, configPath?: string) {
    this.configPath = configPath;
    this.config = this.mergeConfigs(DEFAULT_MCP_CONFIG, initialConfig || {});
    
    // Apply environment-specific overrides
    const envConfig = ENVIRONMENT_CONFIGS[this.config.environment];
    if (envConfig) {
      this.config = this.mergeConfigs(this.config, envConfig);
    }
  }

  /**
   * Get the current configuration
   */
  getConfig(): MCPOrchestratorConfig {
    return { ...this.config };
  }

  /**
   * Update configuration
   */
  updateConfig(updates: Partial<MCPOrchestratorConfig>): void {
    const oldConfig = { ...this.config };
    this.config = this.mergeConfigs(this.config, updates);
    
    // Notify watchers
    this.watchers.forEach(watcher => {
      try {
        watcher(this.config);
      } catch (error) {
        console.error('Error in config watcher:', error);
      }
    });
  }

  /**
   * Load configuration from file
   */
  async loadFromFile(filePath: string): Promise<void> {
    try {
      const fs = await import('fs/promises');
      const configData = await fs.readFile(filePath, 'utf-8');
      const fileConfig = JSON.parse(configData);
      
      this.updateConfig(fileConfig);
      this.configPath = filePath;
    } catch (error) {
      throw new Error(`Failed to load config from ${filePath}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Save configuration to file
   */
  async saveToFile(filePath?: string): Promise<void> {
    const targetPath = filePath || this.configPath;
    if (!targetPath) {
      throw new Error('No file path specified for saving configuration');
    }

    try {
      const fs = await import('fs/promises');
      const configData = JSON.stringify(this.config, null, 2);
      await fs.writeFile(targetPath, configData, 'utf-8');
    } catch (error) {
      throw new Error(`Failed to save config to ${targetPath}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Load configuration from environment variables
   */
  loadFromEnvironment(): void {
    const envConfig: Partial<MCPOrchestratorConfig> = {};

    // Environment
    if (process.env.MCP_ENVIRONMENT) {
      envConfig.environment = process.env.MCP_ENVIRONMENT as any;
    }

    // Debug mode
    if (process.env.MCP_DEBUG_MODE) {
      envConfig.enableDebugMode = process.env.MCP_DEBUG_MODE === 'true';
    }

    // Load balancer strategy
    if (process.env.MCP_LOAD_BALANCER_STRATEGY) {
      envConfig.loadBalancer = {
        ...this.config.loadBalancer,
        strategy: process.env.MCP_LOAD_BALANCER_STRATEGY as LoadBalancingStrategy
      };
    }

    // Health check interval
    if (process.env.MCP_HEALTH_CHECK_INTERVAL) {
      envConfig.loadBalancer = {
        ...this.config.loadBalancer,
        ...envConfig.loadBalancer,
        healthCheckInterval: parseInt(process.env.MCP_HEALTH_CHECK_INTERVAL)
      };
    }

    // Logging level
    if (process.env.MCP_LOG_LEVEL) {
      const logLevel = process.env.MCP_LOG_LEVEL.toUpperCase();
      const logLevelMap: Record<string, LogLevel> = {
        'DEBUG': LogLevel.DEBUG,
        'INFO': LogLevel.INFO,
        'WARN': LogLevel.WARN,
        'ERROR': LogLevel.ERROR,
        'FATAL': LogLevel.FATAL
      };
      
      if (logLevel in logLevelMap) {
        envConfig.logging = {
          ...this.config.logging,
          level: logLevelMap[logLevel]
        };
      }
    }

    // Performance thresholds
    if (process.env.MCP_RESPONSE_TIME_THRESHOLD) {
      envConfig.performance = {
        ...this.config.performance,
        alertThresholds: {
          ...this.config.performance.alertThresholds,
          responseTime: parseInt(process.env.MCP_RESPONSE_TIME_THRESHOLD)
        }
      };
    }

    if (process.env.MCP_ERROR_RATE_THRESHOLD) {
      envConfig.performance = {
        ...this.config.performance,
        ...envConfig.performance,
        alertThresholds: {
          ...this.config.performance.alertThresholds,
          ...envConfig.performance?.alertThresholds,
          errorRate: parseFloat(process.env.MCP_ERROR_RATE_THRESHOLD)
        }
      };
    }

    // Security settings
    if (process.env.MCP_ENABLE_TLS) {
      envConfig.security = {
        ...this.config.security,
        enableTLS: process.env.MCP_ENABLE_TLS === 'true'
      };
    }

    if (process.env.MCP_RATE_LIMIT_MAX_REQUESTS) {
      envConfig.security = {
        ...this.config.security,
        ...envConfig.security,
        rateLimitConfig: {
          ...this.config.security.rateLimitConfig!,
          maxRequests: parseInt(process.env.MCP_RATE_LIMIT_MAX_REQUESTS)
        }
      };
    }

    this.updateConfig(envConfig);
  }

  /**
   * Validate configuration
   */
  validateConfig(): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Validate servers
    if (!Array.isArray(this.config.servers)) {
      errors.push('Servers must be an array');
    } else {
      this.config.servers.forEach((server, index) => {
        if (!server.id) {
          errors.push(`Server at index ${index} missing required field: id`);
        }
        if (!server.name) {
          errors.push(`Server at index ${index} missing required field: name`);
        }
        if (!server.url) {
          errors.push(`Server at index ${index} missing required field: url`);
        }
        if (!Array.isArray(server.capabilities) || server.capabilities.length === 0) {
          errors.push(`Server at index ${index} must have at least one capability`);
        }
      });
    }

    // Validate load balancer
    const validStrategies: LoadBalancingStrategy[] = [
      'round-robin', 'least-connections', 'weighted-response-time', 
      'capability-based', 'adaptive-ml'
    ];
    if (!validStrategies.includes(this.config.loadBalancer.strategy)) {
      errors.push(`Invalid load balancing strategy: ${this.config.loadBalancer.strategy}`);
    }

    // Validate thresholds
    if (this.config.performance.alertThresholds.responseTime <= 0) {
      errors.push('Response time threshold must be positive');
    }
    if (this.config.performance.alertThresholds.errorRate < 0 || 
        this.config.performance.alertThresholds.errorRate > 1) {
      errors.push('Error rate threshold must be between 0 and 1');
    }

    // Validate failover
    if (this.config.failover.maxRetries < 0) {
      errors.push('Max retries must be non-negative');
    }
    if (this.config.failover.retryDelay <= 0) {
      errors.push('Retry delay must be positive');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Add configuration watcher
   */
  addWatcher(watcher: (config: MCPOrchestratorConfig) => void): void {
    this.watchers.push(watcher);
  }

  /**
   * Remove configuration watcher
   */
  removeWatcher(watcher: (config: MCPOrchestratorConfig) => void): void {
    const index = this.watchers.indexOf(watcher);
    if (index > -1) {
      this.watchers.splice(index, 1);
    }
  }

  /**
   * Get configuration for specific server
   */
  getServerConfig(serverId: string): MCPServerConfig | undefined {
    return this.config.servers.find(server => server.id === serverId);
  }

  /**
   * Add or update server configuration
   */
  updateServerConfig(serverConfig: MCPServerConfig): void {
    const existingIndex = this.config.servers.findIndex(s => s.id === serverConfig.id);
    
    if (existingIndex >= 0) {
      this.config.servers[existingIndex] = serverConfig;
    } else {
      this.config.servers.push(serverConfig);
    }

    // Notify watchers
    this.watchers.forEach(watcher => watcher(this.config));
  }

  /**
   * Remove server configuration
   */
  removeServerConfig(serverId: string): boolean {
    const index = this.config.servers.findIndex(s => s.id === serverId);
    
    if (index >= 0) {
      this.config.servers.splice(index, 1);
      this.watchers.forEach(watcher => watcher(this.config));
      return true;
    }
    
    return false;
  }

  /**
   * Deep merge configuration objects
   */
  private mergeConfigs<T extends Record<string, any>>(base: T, override: Partial<T>): T {
    const result = { ...base };
    
    for (const key in override) {
      if (override.hasOwnProperty(key)) {
        const value = override[key];
        
        if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
          result[key] = this.mergeConfigs(result[key] || {} as any, value);
        } else {
          result[key] = value as any;
        }
      }
    }
    
    return result;
  }

  /**
   * Export configuration as JSON string
   */
  exportConfig(): string {
    return JSON.stringify(this.config, null, 2);
  }

  /**
   * Import configuration from JSON string
   */
  importConfig(configJson: string): void {
    try {
      const importedConfig = JSON.parse(configJson);
      this.updateConfig(importedConfig);
    } catch (error) {
      throw new Error(`Failed to import configuration: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Reset configuration to defaults
   */
  resetToDefaults(): void {
    this.config = { ...DEFAULT_MCP_CONFIG };
    this.watchers.forEach(watcher => watcher(this.config));
  }

  /**
   * Get configuration summary for monitoring
   */
  getConfigSummary(): {
    environment: string;
    serverCount: number;
    loadBalancingStrategy: string;
    securityEnabled: boolean;
    debugMode: boolean;
  } {
    return {
      environment: this.config.environment,
      serverCount: this.config.servers.length,
      loadBalancingStrategy: this.config.loadBalancer.strategy,
      securityEnabled: this.config.security.enableTLS && this.config.security.enableRateLimit,
      debugMode: this.config.enableDebugMode
    };
  }
}

/**
 * Create a configuration manager instance
 */
export function createMCPConfigManager(
  initialConfig?: Partial<MCPOrchestratorConfig>,
  configPath?: string
): MCPConfigManager {
  return new MCPConfigManager(initialConfig, configPath);
}

/**
 * Load configuration from environment and file
 */
export async function loadMCPConfig(
  configFilePath?: string,
  loadFromEnv: boolean = true
): Promise<MCPConfigManager> {
  const configManager = new MCPConfigManager();
  
  if (loadFromEnv) {
    configManager.loadFromEnvironment();
  }
  
  if (configFilePath) {
    try {
      await configManager.loadFromFile(configFilePath);
    } catch (error) {
      console.warn(`Could not load config file ${configFilePath}:`, error instanceof Error ? error.message : String(error));
    }
  }
  
  const validation = configManager.validateConfig();
  if (!validation.isValid) {
    throw new Error(`Invalid configuration: ${validation.errors.join(', ')}`);
  }
  
  return configManager;
}