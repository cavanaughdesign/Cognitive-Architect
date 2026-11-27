/**
 * Postcog Memory System
 * 
 * SQLite-based persistent memory for task management, network state,
 * session management, and agent-to-agent coordination.
 */

import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { existsSync, realpathSync } from 'node:fs';
import path from 'path';
import { promises as fs } from 'fs';

/**
 * Task Status
 */
export enum TaskStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled'
}

/**
 * Task Priority
 */
export enum TaskPriority {
  LOW = 'low',
  NORMAL = 'normal',
  HIGH = 'high',
  URGENT = 'urgent'
}

/**
 * Task Record
 */
export interface Task {
  id: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignedPeer?: string;        // Postcog ID that owns this task
  createdBy: string;             // Postcog ID that created the task
  createdAt: number;             // Unix timestamp
  updatedAt: number;             // Unix timestamp
  completedAt?: number;          // Unix timestamp
  deadline?: number;             // Unix timestamp
  result?: string;               // Task result/output
  error?: string;                // Error message if failed
  metadata?: string;             // JSON metadata
}

/**
 * Network Peer Record
 */
export interface NetworkPeer {
  peerId: string;                // Postcog network ID
  cardData: string;              // JSON of PostcogNetworkCard
  trustScore: number;            // 0.0 - 1.0
  lastSeen: number;              // Unix timestamp
  totalTasks: number;            // Total tasks delegated to this peer
  successfulTasks: number;       // Successfully completed tasks
  failedTasks: number;           // Failed tasks
  avgResponseTime: number;       // Average response time in ms
  capabilities: string;          // JSON array of capabilities
  status: 'online' | 'offline' | 'busy';
}

/**
 * Session Record
 */
export interface Session {
  sessionId: string;
  peerId: string;                // Associated Postcog
  stateData: string;             // JSON state
  createdAt: number;
  expiresAt?: number;
  active: boolean;
}

/**
 * Setting Record
 */
export interface Setting {
  key: string;
  value: string;
  category?: string;
  updatedAt: number;
}

/**
 * Memory Manager - SQLite persistence layer
 */
export class MemoryManager {
  private db?: DatabaseSync;
  private readonly legacyPath: string;
  
  constructor(dataDir: string, private readonly dbPath: string) {
    this.legacyPath = path.resolve(dataDir, 'postcog-memory.db');
  }
  
  /**
   * Initialize database and create schema
   */
  async initialize(): Promise<void> {
    try {
      // Ensure data directory exists
      const dataDir = path.dirname(this.dbPath);
      console.log(`📁 Creating data directory: ${dataDir}`);
      await fs.mkdir(dataDir, { recursive: true });
      
      console.log(`📁 Opening memory database at ${this.dbPath}`);
      
      this.db = new DatabaseSync(this.dbPath, { enableForeignKeyConstraints: false });
      this.db.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;');
      this.createSchema();
      this.importLegacyMemory();
    } catch (error: any) {
      console.error('❌ Memory system initialization failed:', error.message);
      console.error('   Database path:', this.dbPath);
      this.db?.close();
      this.db = undefined;
      throw error;
    }
  }
  
  /**
   * Create database schema
   */
  private createSchema(): void {
    this.ensureInitialized();
    
    this.db!.exec(`
      -- Tasks table
      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        description TEXT NOT NULL,
        status TEXT NOT NULL,
        priority TEXT NOT NULL DEFAULT 'normal',
        assigned_peer TEXT,
        created_by TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        completed_at INTEGER,
        deadline INTEGER,
        result TEXT,
        error TEXT,
        metadata TEXT
      );
      
      CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
      CREATE INDEX IF NOT EXISTS idx_tasks_assigned_peer ON tasks(assigned_peer);
      CREATE INDEX IF NOT EXISTS idx_tasks_created_by ON tasks(created_by);
      CREATE INDEX IF NOT EXISTS idx_tasks_created_at ON tasks(created_at);
      
      -- Network peers table
      CREATE TABLE IF NOT EXISTS network_peers (
        peer_id TEXT PRIMARY KEY,
        card_data TEXT NOT NULL,
        trust_score REAL NOT NULL DEFAULT 0.5,
        last_seen INTEGER NOT NULL,
        total_tasks INTEGER NOT NULL DEFAULT 0,
        successful_tasks INTEGER NOT NULL DEFAULT 0,
        failed_tasks INTEGER NOT NULL DEFAULT 0,
        avg_response_time REAL NOT NULL DEFAULT 0,
        capabilities TEXT,
        status TEXT NOT NULL DEFAULT 'offline'
      );
      
      CREATE INDEX IF NOT EXISTS idx_peers_last_seen ON network_peers(last_seen);
      CREATE INDEX IF NOT EXISTS idx_peers_status ON network_peers(status);
      CREATE INDEX IF NOT EXISTS idx_peers_trust_score ON network_peers(trust_score);
      
      -- Sessions table
      CREATE TABLE IF NOT EXISTS sessions (
        session_id TEXT PRIMARY KEY,
        peer_id TEXT NOT NULL,
        state_data TEXT,
        created_at INTEGER NOT NULL,
        expires_at INTEGER,
        active INTEGER NOT NULL DEFAULT 1
      );
      
      CREATE INDEX IF NOT EXISTS idx_sessions_peer_id ON sessions(peer_id);
      CREATE INDEX IF NOT EXISTS idx_sessions_active ON sessions(active);
      
      -- Settings table
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        category TEXT,
        updated_at INTEGER NOT NULL
      );
      
      CREATE INDEX IF NOT EXISTS idx_settings_category ON settings(category);
      
      -- Task history for analytics
      CREATE TABLE IF NOT EXISTS task_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        task_id TEXT NOT NULL,
        peer_id TEXT,
        action TEXT NOT NULL,
        timestamp INTEGER NOT NULL,
        metadata TEXT,
        FOREIGN KEY (task_id) REFERENCES tasks(id)
      );
      
      CREATE INDEX IF NOT EXISTS idx_task_history_task_id ON task_history(task_id);
      CREATE INDEX IF NOT EXISTS idx_task_history_timestamp ON task_history(timestamp);
    `);
  }
  
  private importLegacyMemory(): void {
    if (!existsSync(this.legacyPath) || realpathSync(this.legacyPath) === realpathSync(this.dbPath)) return;
    const db = this.db!;
    const tables = ['tasks', 'network_peers', 'sessions', 'settings', 'task_history'];
    db.exec('CREATE TABLE IF NOT EXISTS postcog_import (source TEXT PRIMARY KEY)');
    db.exec('BEGIN IMMEDIATE');
    try {
      const source = realpathSync(this.legacyPath);
      const imported = db.prepare('SELECT source FROM postcog_import').get();
      if (imported?.source !== source) {
        if (imported) throw new Error('This database already contains memory imported from another Postcog store');
        const legacy = new DatabaseSync(source, { readOnly: true });
        try {
          legacy.exec('PRAGMA busy_timeout = 5000; BEGIN');
          for (const table of tables) {
            if (db.prepare(`SELECT 1 FROM ${table} LIMIT 1`).get()) {
              throw new Error(`Cannot import legacy Postcog data into populated table ${table}`);
            }
            const columns = db.prepare(`PRAGMA table_info(${table})`).all().map(row => row.name as string);
            const fields = columns.join(', ');
            const insert = db.prepare(`INSERT INTO ${table} (${fields}) VALUES (${columns.map(() => '?').join(', ')})`);
            for (const row of legacy.prepare(`SELECT ${fields} FROM ${table}`).iterate()) {
              insert.run(...columns.map(column => row[column]));
            }
            const { count } = legacy.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get()!;
            if (db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get()!.count !== count) {
              throw new Error(`Legacy Postcog row count differs for ${table}`);
            }
          }
          db.prepare('INSERT INTO postcog_import (source) VALUES (?)').run(source);
        } finally {
          legacy.close();
        }
      }
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  private run(sql: string, values: SQLInputValue | (SQLInputValue | undefined)[]) {
    const args = Array.isArray(values) ? values.map(value => value ?? null) : [values];
    return this.db!.prepare(sql).run(...args);
  }

  private get<T>(sql: string, ...args: SQLInputValue[]): T | undefined {
    return this.db!.prepare(sql).get(...args) as T | undefined;
  }

  private all<T>(sql: string, values?: SQLInputValue | SQLInputValue[]): T {
    const args = values === undefined ? [] : Array.isArray(values) ? values : [values];
    return this.db!.prepare(sql).all(...args) as T;
  }

  /**
   * Check if database is ready
   */
  isInitialized(): boolean {
    return this.db !== undefined;
  }
  
  /**
   * Get database path
   */
  getDatabasePath(): string {
    return this.dbPath;
  }
  
  /**
   * Ensure database is initialized before operations
   */
  private ensureInitialized(): void {
    if (!this.db) {
      throw new Error('Database not initialized - call initialize() first');
    }
  }
  
  // ===== Task Operations =====
  
  /**
   * Create a new task
   */
  async createTask(task: Omit<Task, 'createdAt' | 'updatedAt'>): Promise<Task> {
    this.ensureInitialized();
    
    const now = Date.now();
    const fullTask: Task = {
      ...task,
      createdAt: now,
      updatedAt: now
    };
    
    await this.run(`
      INSERT INTO tasks (
        id, description, status, priority, assigned_peer, created_by,
        created_at, updated_at, completed_at, deadline, result, error, metadata
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      fullTask.id,
      fullTask.description,
      fullTask.status,
      fullTask.priority,
      fullTask.assignedPeer,
      fullTask.createdBy,
      fullTask.createdAt,
      fullTask.updatedAt,
      fullTask.completedAt,
      fullTask.deadline,
      fullTask.result,
      fullTask.error,
      fullTask.metadata
    ]);
    
    await this.recordTaskHistory(fullTask.id, task.createdBy, 'created');
    
    return fullTask;
  }
  
  /**
   * Get task by ID
   */
  async getTask(id: string): Promise<Task | undefined> {
    this.ensureInitialized();
    
    return this.get<Task>('SELECT * FROM tasks WHERE id = ?', id);
  }
  
  /**
   * Update task
   */
  async updateTask(id: string, updates: Partial<Task>): Promise<void> {
    this.ensureInitialized();
    
    const fields: string[] = [];
    const values: any[] = [];
    
    for (const [key, value] of Object.entries(updates)) {
      if (key !== 'id' && key !== 'createdAt') {
        fields.push(`${this.camelToSnake(key)} = ?`);
        values.push(value);
      }
    }
    
    if (fields.length === 0) return;
    
    fields.push('updated_at = ?');
    values.push(Date.now());
    values.push(id);
    
    await this.run(
      `UPDATE tasks SET ${fields.join(', ')} WHERE id = ?`,
      values
    );
    
    await this.recordTaskHistory(id, updates.assignedPeer || 'system', 'updated', JSON.stringify(updates));
  }
  
  /**
   * List tasks with filters
   */
  async listTasks(filters?: {
    status?: TaskStatus;
    assignedPeer?: string;
    createdBy?: string;
    limit?: number;
    offset?: number;
  }): Promise<Task[]> {
    this.ensureInitialized();
    
    let query = 'SELECT * FROM tasks WHERE 1=1';
    const params: any[] = [];
    
    if (filters?.status) {
      query += ' AND status = ?';
      params.push(filters.status);
    }
    
    if (filters?.assignedPeer) {
      query += ' AND assigned_peer = ?';
      params.push(filters.assignedPeer);
    }
    
    if (filters?.createdBy) {
      query += ' AND created_by = ?';
      params.push(filters.createdBy);
    }
    
    query += ' ORDER BY created_at DESC';
    
    if (filters?.limit) {
      query += ' LIMIT ?';
      params.push(filters.limit);
      
      if (filters?.offset) {
        query += ' OFFSET ?';
        params.push(filters.offset);
      }
    }
    
    return this.all<Task[]>(query, params);
  }
  
  /**
   * Delete task
   */
  async deleteTask(id: string): Promise<void> {
    this.ensureInitialized();
    
    await this.recordTaskHistory(id, 'system', 'deleted');
    await this.run('DELETE FROM tasks WHERE id = ?', id);
  }
  
  // ===== Network Peer Operations =====
  
  /**
   * Register or update a network peer
   */
  async upsertPeer(peer: NetworkPeer): Promise<void> {
    this.ensureInitialized();
    
    await this.run(`
      INSERT INTO network_peers (
        peer_id, card_data, trust_score, last_seen, total_tasks,
        successful_tasks, failed_tasks, avg_response_time, capabilities, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(peer_id) DO UPDATE SET
        card_data = excluded.card_data,
        trust_score = excluded.trust_score,
        last_seen = excluded.last_seen,
        total_tasks = excluded.total_tasks,
        successful_tasks = excluded.successful_tasks,
        failed_tasks = excluded.failed_tasks,
        avg_response_time = excluded.avg_response_time,
        capabilities = excluded.capabilities,
        status = excluded.status
    `, [
      peer.peerId,
      peer.cardData,
      peer.trustScore,
      peer.lastSeen,
      peer.totalTasks,
      peer.successfulTasks,
      peer.failedTasks,
      peer.avgResponseTime,
      peer.capabilities,
      peer.status
    ]);
  }
  
  /**
   * Get peer by ID
   */
  async getPeer(peerId: string): Promise<NetworkPeer | undefined> {
    this.ensureInitialized();
    
    return this.get<NetworkPeer>('SELECT * FROM network_peers WHERE peer_id = ?', peerId);
  }
  
  /**
   * List all peers
   */
  async listPeers(status?: 'online' | 'offline' | 'busy'): Promise<NetworkPeer[]> {
    this.ensureInitialized();
    
    if (status) {
      return this.all<NetworkPeer[]>('SELECT * FROM network_peers WHERE status = ? ORDER BY trust_score DESC', status);
    }
    
    return this.all<NetworkPeer[]>('SELECT * FROM network_peers ORDER BY trust_score DESC');
  }
  
  /**
   * Update peer trust score based on task outcomes
   */
  async updatePeerTrustScore(peerId: string, success: boolean, responseTime: number): Promise<void> {
    this.ensureInitialized();
    
    const peer = await this.getPeer(peerId);
    if (!peer) return;
    
    // Calculate new metrics
    const totalTasks = peer.totalTasks + 1;
    const successfulTasks = peer.successfulTasks + (success ? 1 : 0);
    const failedTasks = peer.failedTasks + (success ? 0 : 1);
    const avgResponseTime = (peer.avgResponseTime * peer.totalTasks + responseTime) / totalTasks;
    
    // Calculate new trust score (weighted by success rate and response time)
    const successRate = successfulTasks / totalTasks;
    const responseTimePenalty = Math.min(1, responseTime / 30000); // Penalty if > 30s
    const trustScore = successRate * (1 - responseTimePenalty * 0.2); // Max 20% penalty
    
    await this.run(`
      UPDATE network_peers SET
        total_tasks = ?,
        successful_tasks = ?,
        failed_tasks = ?,
        avg_response_time = ?,
        trust_score = ?,
        last_seen = ?
      WHERE peer_id = ?
    `, [totalTasks, successfulTasks, failedTasks, avgResponseTime, trustScore, Date.now(), peerId]);
  }
  
  /**
   * Mark peers as offline if not seen recently
   */
  async pruneOfflinePeers(timeoutMs = 300000): Promise<void> {
    this.ensureInitialized();
    
    const threshold = Date.now() - timeoutMs;
    await this.run(
      "UPDATE network_peers SET status = 'offline' WHERE last_seen < ? AND status != 'offline'",
      threshold
    );
  }
  
  // ===== Session Operations =====
  
  /**
   * Create session
   */
  async createSession(session: Omit<Session, 'createdAt'>): Promise<Session> {
    this.ensureInitialized();
    
    const fullSession: Session = {
      ...session,
      createdAt: Date.now()
    };
    
    await this.run(`
      INSERT INTO sessions (session_id, peer_id, state_data, created_at, expires_at, active)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [
      fullSession.sessionId,
      fullSession.peerId,
      fullSession.stateData,
      fullSession.createdAt,
      fullSession.expiresAt,
      fullSession.active ? 1 : 0
    ]);
    
    return fullSession;
  }
  
  /**
   * Get session
   */
  async getSession(sessionId: string): Promise<Session | undefined> {
    this.ensureInitialized();
    
    const session = await this.get<Session>('SELECT * FROM sessions WHERE session_id = ?', sessionId);
    if (session) {
      session.active = Boolean(session.active);
    }
    return session;
  }
  
  /**
   * Update session state
   */
  async updateSessionState(sessionId: string, stateData: string): Promise<void> {
    this.ensureInitialized();
    
    await this.run(
      'UPDATE sessions SET state_data = ? WHERE session_id = ?',
      [stateData, sessionId]
    );
  }
  
  /**
   * End session
   */
  async endSession(sessionId: string): Promise<void> {
    this.ensureInitialized();
    
    await this.run(
      'UPDATE sessions SET active = 0 WHERE session_id = ?',
      sessionId
    );
  }
  
  /**
   * Clean up expired sessions
   */
  async pruneExpiredSessions(): Promise<void> {
    this.ensureInitialized();
    
    await this.run(
      'DELETE FROM sessions WHERE expires_at IS NOT NULL AND expires_at < ?',
      Date.now()
    );
  }
  
  // ===== Settings Operations =====
  
  /**
   * Set setting
   */
  async setSetting(key: string, value: string, category?: string): Promise<void> {
    this.ensureInitialized();
    
    await this.run(`
      INSERT INTO settings (key, value, category, updated_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET
        value = excluded.value,
        category = excluded.category,
        updated_at = excluded.updated_at
    `, [key, value, category, Date.now()]);
  }
  
  /**
   * Get setting
   */
  async getSetting(key: string): Promise<string | undefined> {
    this.ensureInitialized();
    
    const result = await this.get<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
    return result?.value;
  }
  
  /**
   * List settings by category
   */
  async listSettings(category?: string): Promise<Setting[]> {
    this.ensureInitialized();
    
    if (category) {
      return this.all<Setting[]>('SELECT * FROM settings WHERE category = ?', category);
    }
    
    return this.all<Setting[]>('SELECT * FROM settings');
  }
  
  // ===== Analytics & Helpers =====
  
  /**
   * Record task history entry
   */
  private async recordTaskHistory(taskId: string, peerId: string, action: string, metadata?: string): Promise<void> {
    this.ensureInitialized();
    
    await this.run(`
      INSERT INTO task_history (task_id, peer_id, action, timestamp, metadata)
      VALUES (?, ?, ?, ?, ?)
    `, [taskId, peerId, action, Date.now(), metadata]);
  }
  
  /**
   * Get task analytics
   */
  async getTaskAnalytics(): Promise<{
    totalTasks: number;
    byStatus: Record<TaskStatus, number>;
    avgCompletionTime: number;
    successRate: number;
  }> {
    this.ensureInitialized();
    
    const total = await this.get<{ count: number }>('SELECT COUNT(*) as count FROM tasks');
    
    const byStatus: Record<TaskStatus, number> = {
      [TaskStatus.PENDING]: 0,
      [TaskStatus.IN_PROGRESS]: 0,
      [TaskStatus.COMPLETED]: 0,
      [TaskStatus.FAILED]: 0,
      [TaskStatus.CANCELLED]: 0
    };
    
    const statusCounts = await this.all<Array<{ status: TaskStatus; count: number }>>(
      'SELECT status, COUNT(*) as count FROM tasks GROUP BY status'
    );
    
    for (const { status, count } of statusCounts) {
      byStatus[status as TaskStatus] = count;
    }
    
    const completed = await this.all<Array<{ avg_time: number }>>(
      'SELECT AVG(completed_at - created_at) as avg_time FROM tasks WHERE completed_at IS NOT NULL'
    );
    
    const successRate = total?.count ? (byStatus[TaskStatus.COMPLETED] / total.count) : 0;
    
    return {
      totalTasks: total?.count || 0,
      byStatus,
      avgCompletionTime: completed[0]?.avg_time || 0,
      successRate
    };
  }
  
  /**
   * Get network analytics
   */
  async getNetworkAnalytics(): Promise<{
    totalPeers: number;
    onlinePeers: number;
    avgTrustScore: number;
    topPerformers: NetworkPeer[];
  }> {
    this.ensureInitialized();
    
    const total = await this.get<{ count: number }>('SELECT COUNT(*) as count FROM network_peers');
    const online = await this.get<{ count: number }>("SELECT COUNT(*) as count FROM network_peers WHERE status = 'online'");
    const avgTrust = await this.get<{ avg: number }>('SELECT AVG(trust_score) as avg FROM network_peers');
    const topPerformers = await this.all<NetworkPeer[]>(
      'SELECT * FROM network_peers ORDER BY trust_score DESC LIMIT 5'
    );
    
    return {
      totalPeers: total?.count || 0,
      onlinePeers: online?.count || 0,
      avgTrustScore: avgTrust?.avg || 0,
      topPerformers
    };
  }
  
  /**
   * Helper: Convert camelCase to snake_case
   */
  private camelToSnake(str: string): string {
    return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
  }
  
  /**
   * Close database connection
   */
  async close(): Promise<void> {
    if (this.db) {
      this.db.close();
      this.db = undefined;
      console.log('📁 Memory database closed');
    }
  }
}
