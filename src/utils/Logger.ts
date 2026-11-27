/**
 * Advanced Logger with structured logging and multiple output targets
 */
export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  FATAL = 4
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  metadata?: Record<string, any>;
  context?: string;
  correlationId?: string;
  source?: string;
}

export interface LoggerConfig {
  level: LogLevel;
  enableConsole: boolean;
  enableFile: boolean;
  enableStructured: boolean;
  filePath?: string;
  maxFileSize?: number;
  maxFiles?: number;
  context?: string;
}

export class Logger {
  private config: LoggerConfig;
  private context: string;

  constructor(config: Partial<LoggerConfig> = {}, context: string = 'default') {
    this.config = {
      level: LogLevel.INFO,
      enableConsole: true,
      enableFile: false,
      enableStructured: true,
      maxFileSize: 10 * 1024 * 1024, // 10MB
      maxFiles: 5,
      ...config
    };
    this.context = context;
  }

  /**
   * Create a child logger with additional context
   */
  child(context: string, metadata: Record<string, any> = {}): Logger {
    const childLogger = new Logger(this.config, `${this.context}:${context}`);
    return childLogger;
  }

  /**
   * Log debug message
   */
  debug(message: string, metadata?: Record<string, any>): void {
    this.log(LogLevel.DEBUG, message, metadata);
  }

  /**
   * Log info message
   */
  info(message: string, metadata?: Record<string, any>): void {
    this.log(LogLevel.INFO, message, metadata);
  }

  /**
   * Log warning message
   */
  warn(message: string, metadata?: Record<string, any>): void {
    this.log(LogLevel.WARN, message, metadata);
  }

  /**
   * Log error message
   */
  error(message: string, metadata?: Record<string, any>): void {
    this.log(LogLevel.ERROR, message, metadata);
  }

  /**
   * Log fatal message
   */
  fatal(message: string, metadata?: Record<string, any>): void {
    this.log(LogLevel.FATAL, message, metadata);
  }

  /**
   * Core logging method
   */
  private log(level: LogLevel, message: string, metadata?: Record<string, any>): void {
    if (level < this.config.level) {
      return;
    }

    const logEntry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      metadata,
      context: this.context,
      correlationId: this.generateCorrelationId(),
      source: 'cognitive-architect'
    };

    if (this.config.enableConsole) {
      this.logToConsole(logEntry);
    }

    if (this.config.enableFile && this.config.filePath) {
      this.logToFile(logEntry);
    }
  }

  /**
   * Log to console with formatting
   */
  private logToConsole(entry: LogEntry): void {
    const levelName = LogLevel[entry.level];
    const timestamp = entry.timestamp;
    const context = entry.context ? `[${entry.context}]` : '';
    
    let colorCode = '';
    let resetCode = '\x1b[0m';
    
    // Add colors for different log levels
    switch (entry.level) {
      case LogLevel.DEBUG:
        colorCode = '\x1b[36m'; // Cyan
        break;
      case LogLevel.INFO:
        colorCode = '\x1b[32m'; // Green
        break;
      case LogLevel.WARN:
        colorCode = '\x1b[33m'; // Yellow
        break;
      case LogLevel.ERROR:
        colorCode = '\x1b[31m'; // Red
        break;
      case LogLevel.FATAL:
        colorCode = '\x1b[35m'; // Magenta
        break;
    }

    const formattedMessage = `${colorCode}${timestamp} [${levelName}]${context} ${entry.message}${resetCode}`;
    
    if (this.config.enableStructured && entry.metadata) {
      console.log(formattedMessage, entry.metadata);
    } else {
      console.log(formattedMessage);
    }
  }

  /**
   * Log to file (simplified implementation)
   */
  private logToFile(entry: LogEntry): void {
    // In a real implementation, this would write to a file
    // For now, we'll just store it in memory or use a simple file write
    const logLine = JSON.stringify(entry) + '\n';
    
    // This would typically use fs.appendFile or a logging library like Winston
    // For demo purposes, we'll just log to console with a file prefix
    if (process.env.NODE_ENV === 'development') {
      console.log(`[FILE] ${logLine.trim()}`);
    }
  }

  /**
   * Generate correlation ID for request tracking
   */
  private generateCorrelationId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Set log level
   */
  setLevel(level: LogLevel): void {
    this.config.level = level;
  }

  /**
   * Get current log level
   */
  getLevel(): LogLevel {
    return this.config.level;
  }

  /**
   * Check if level is enabled
   */
  isLevelEnabled(level: LogLevel): boolean {
    return level >= this.config.level;
  }
}

/**
 * Create a default logger instance
 */
export function createLogger(context: string = 'default', config: Partial<LoggerConfig> = {}): Logger {
  return new Logger(config, context);
}

/**
 * Global logger instance
 */
export const logger = createLogger('global');