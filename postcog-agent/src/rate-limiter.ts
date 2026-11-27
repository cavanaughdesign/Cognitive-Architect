/**
 * Rate Limiter with Retry System
 * 
 * Prevents abuse and implements exponential backoff retry logic
 * for failed operations across the Postcog network.
 */

import { EventEmitter } from 'events';

/**
 * Rate limit configuration
 */
export interface RateLimitConfig {
  maxRequests: number;           // Max requests per window
  windowMs: number;              // Time window in milliseconds
  blockDurationMs?: number;      // How long to block after limit reached
}

/**
 * Retry configuration
 */
export interface RetryConfig {
  maxRetries: number;            // Maximum retry attempts
  initialDelayMs: number;        // Initial delay before first retry
  maxDelayMs: number;            // Maximum delay between retries
  backoffMultiplier: number;     // Exponential backoff multiplier (e.g., 2.0)
  jitterMs?: number;             // Random jitter to add to delay
}

/**
 * Request record for rate limiting
 */
interface RequestRecord {
  timestamps: number[];          // Request timestamps within window
  blockedUntil?: number;         // Block expiration timestamp
}

/**
 * Retry attempt record
 */
interface RetryAttempt {
  attempt: number;               // Current attempt number
  nextRetryAt: number;           // When to retry next
  lastError?: Error;             // Last error encountered
}

/**
 * Rate Limiter
 */
export class RateLimiter {
  private records = new Map<string, RequestRecord>();
  private config: Required<RateLimitConfig>;
  private cleanupInterval?: NodeJS.Timeout;
  
  constructor(config: RateLimitConfig) {
    this.config = {
      maxRequests: config.maxRequests,
      windowMs: config.windowMs,
      blockDurationMs: config.blockDurationMs || config.windowMs * 2
    };
    
    // Periodic cleanup of old records
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, this.config.windowMs);
  }
  
  /**
   * Check if request is allowed for given identifier (peer ID, channel, etc.)
   */
  isAllowed(identifier: string): boolean {
    const now = Date.now();
    let record = this.records.get(identifier);
    
    // Initialize record if not exists
    if (!record) {
      record = { timestamps: [] };
      this.records.set(identifier, record);
    }
    
    // Check if blocked
    if (record.blockedUntil && now < record.blockedUntil) {
      return false;
    }
    
    // Clear block if expired
    if (record.blockedUntil && now >= record.blockedUntil) {
      record.blockedUntil = undefined;
    }
    
    // Remove timestamps outside the window
    const windowStart = now - this.config.windowMs;
    record.timestamps = record.timestamps.filter(ts => ts > windowStart);
    
    // Check if limit reached
    if (record.timestamps.length >= this.config.maxRequests) {
      record.blockedUntil = now + this.config.blockDurationMs;
      return false;
    }
    
    // Allow request and record timestamp
    record.timestamps.push(now);
    return true;
  }
  
  /**
   * Get remaining requests for identifier
   */
  getRemaining(identifier: string): number {
    const record = this.records.get(identifier);
    if (!record) return this.config.maxRequests;
    
    const now = Date.now();
    const windowStart = now - this.config.windowMs;
    const recentRequests = record.timestamps.filter(ts => ts > windowStart).length;
    
    return Math.max(0, this.config.maxRequests - recentRequests);
  }
  
  /**
   * Get time until rate limit resets
   */
  getResetTime(identifier: string): number {
    const record = this.records.get(identifier);
    if (!record || record.timestamps.length === 0) return 0;
    
    const now = Date.now();
    const oldestTimestamp = Math.min(...record.timestamps);
    const resetTime = oldestTimestamp + this.config.windowMs;
    
    return Math.max(0, resetTime - now);
  }
  
  /**
   * Check if identifier is currently blocked
   */
  isBlocked(identifier: string): boolean {
    const record = this.records.get(identifier);
    if (!record || !record.blockedUntil) return false;
    
    return Date.now() < record.blockedUntil;
  }
  
  /**
   * Get block expiration time
   */
  getBlockExpiration(identifier: string): number | undefined {
    const record = this.records.get(identifier);
    return record?.blockedUntil;
  }
  
  /**
   * Manually block an identifier (e.g., for abuse detection)
   */
  block(identifier: string, durationMs?: number): void {
    const now = Date.now();
    const duration = durationMs || this.config.blockDurationMs;
    
    let record = this.records.get(identifier);
    if (!record) {
      record = { timestamps: [] };
      this.records.set(identifier, record);
    }
    
    record.blockedUntil = now + duration;
  }
  
  /**
   * Manually unblock an identifier
   */
  unblock(identifier: string): void {
    const record = this.records.get(identifier);
    if (record) {
      record.blockedUntil = undefined;
    }
  }
  
  /**
   * Reset rate limit for identifier
   */
  reset(identifier: string): void {
    this.records.delete(identifier);
  }
  
  /**
   * Cleanup old records
   */
  private cleanup(): void {
    const now = Date.now();
    const windowStart = now - this.config.windowMs;
    
    for (const [identifier, record] of this.records.entries()) {
      // Remove old timestamps
      record.timestamps = record.timestamps.filter(ts => ts > windowStart);
      
      // Remove record if empty and not blocked
      if (record.timestamps.length === 0 && (!record.blockedUntil || now >= record.blockedUntil)) {
        this.records.delete(identifier);
      }
    }
  }
  
  /**
   * Get statistics
   */
  getStats(): {
    totalIdentifiers: number;
    blockedIdentifiers: number;
    config: Required<RateLimitConfig>;
  } {
    const now = Date.now();
    const blockedCount = Array.from(this.records.values())
      .filter(r => r.blockedUntil && now < r.blockedUntil)
      .length;
    
    return {
      totalIdentifiers: this.records.size,
      blockedIdentifiers: blockedCount,
      config: this.config
    };
  }
  
  /**
   * Shutdown and cleanup
   */
  shutdown(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = undefined;
    }
    this.records.clear();
  }
}

/**
 * Retry Manager with Exponential Backoff
 */
export class RetryManager extends EventEmitter {
  private retries = new Map<string, RetryAttempt>();
  private config: Required<RetryConfig>;
  
  constructor(config: RetryConfig) {
    super();
    this.config = {
      maxRetries: config.maxRetries,
      initialDelayMs: config.initialDelayMs,
      maxDelayMs: config.maxDelayMs,
      backoffMultiplier: config.backoffMultiplier,
      jitterMs: config.jitterMs || 100
    };
  }
  
  /**
   * Execute operation with automatic retry
   */
  async executeWithRetry<T>(
    identifier: string,
    operation: () => Promise<T>,
    shouldRetry?: (error: Error) => boolean
  ): Promise<T> {
    let attempt = this.retries.get(identifier);
    
    if (!attempt) {
      attempt = {
        attempt: 0,
        nextRetryAt: Date.now()
      };
      this.retries.set(identifier, attempt);
    }
    
    // Check if we should wait before retrying
    const now = Date.now();
    if (now < attempt.nextRetryAt) {
      const waitTime = attempt.nextRetryAt - now;
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
    
    try {
      const result = await operation();
      
      // Success - clear retry state
      this.retries.delete(identifier);
      this.emit('success', { identifier, attempt: attempt.attempt });
      
      return result;
      
    } catch (error: any) {
      attempt.lastError = error;
      attempt.attempt++;
      
      // Check if we should retry this error
      if (shouldRetry && !shouldRetry(error)) {
        this.retries.delete(identifier);
        this.emit('failed', { identifier, error, attempt: attempt.attempt, willRetry: false });
        throw error;
      }
      
      // Check if max retries reached
      if (attempt.attempt >= this.config.maxRetries) {
        this.retries.delete(identifier);
        this.emit('exhausted', { identifier, error, attempts: attempt.attempt });
        throw new Error(`Max retries (${this.config.maxRetries}) exceeded: ${error.message}`);
      }
      
      // Calculate next retry delay with exponential backoff
      const baseDelay = this.config.initialDelayMs * Math.pow(this.config.backoffMultiplier, attempt.attempt - 1);
      const jitter = Math.random() * this.config.jitterMs;
      const delay = Math.min(baseDelay + jitter, this.config.maxDelayMs);
      
      attempt.nextRetryAt = Date.now() + delay;
      
      this.emit('retry', {
        identifier,
        error,
        attempt: attempt.attempt,
        nextRetryIn: delay
      });
      
      // Retry
      return this.executeWithRetry(identifier, operation, shouldRetry);
    }
  }
  
  /**
   * Get retry state for identifier
   */
  getRetryState(identifier: string): RetryAttempt | undefined {
    return this.retries.get(identifier);
  }
  
  /**
   * Check if operation is currently in retry state
   */
  isRetrying(identifier: string): boolean {
    return this.retries.has(identifier);
  }
  
  /**
   * Reset retry state for identifier
   */
  reset(identifier: string): void {
    this.retries.delete(identifier);
  }
  
  /**
   * Reset all retry states
   */
  resetAll(): void {
    this.retries.clear();
  }
  
  /**
   * Get statistics
   */
  getStats(): {
    totalRetrying: number;
    avgAttempts: number;
    config: Required<RetryConfig>;
  } {
    const attempts = Array.from(this.retries.values());
    const avgAttempts = attempts.length > 0
      ? attempts.reduce((sum, r) => sum + r.attempt, 0) / attempts.length
      : 0;
    
    return {
      totalRetrying: this.retries.size,
      avgAttempts,
      config: this.config
    };
  }
}

/**
 * Combined Rate Limiter with Retry Manager
 */
export class RateLimitedRetryManager {
  private rateLimiter: RateLimiter;
  private retryManager: RetryManager;
  
  constructor(
    rateLimitConfig: RateLimitConfig,
    retryConfig: RetryConfig
  ) {
    this.rateLimiter = new RateLimiter(rateLimitConfig);
    this.retryManager = new RetryManager(retryConfig);
    
    // Forward retry events
    this.retryManager.on('retry', (data) => {
      console.log(`⏳ Retry #${data.attempt} for ${data.identifier} in ${data.nextRetryIn}ms: ${data.error.message}`);
    });
    
    this.retryManager.on('exhausted', (data) => {
      console.error(`❌ Max retries exhausted for ${data.identifier} after ${data.attempts} attempts`);
    });
  }
  
  /**
   * Execute operation with rate limiting and retry
   */
  async execute<T>(
    identifier: string,
    operation: () => Promise<T>,
    shouldRetry?: (error: Error) => boolean
  ): Promise<T> {
    // Check rate limit
    if (!this.rateLimiter.isAllowed(identifier)) {
      const resetTime = this.rateLimiter.getResetTime(identifier);
      throw new Error(`Rate limit exceeded for ${identifier}. Resets in ${resetTime}ms`);
    }
    
    // Execute with retry
    return this.retryManager.executeWithRetry(identifier, operation, shouldRetry);
  }
  
  /**
   * Get combined statistics
   */
  getStats(): {
    rateLimit: ReturnType<RateLimiter['getStats']>;
    retry: ReturnType<RetryManager['getStats']>;
  } {
    return {
      rateLimit: this.rateLimiter.getStats(),
      retry: this.retryManager.getStats()
    };
  }
  
  /**
   * Shutdown both systems
   */
  shutdown(): void {
    this.rateLimiter.shutdown();
    this.retryManager.resetAll();
  }
}
