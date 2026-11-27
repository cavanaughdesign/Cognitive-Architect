import { createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { z } from 'zod/v4';

export const reviewInput = z.object({
  problem: z.string().trim().min(1).max(8_000).describe('The decision or architecture to review'),
  constraints: z.array(z.string().trim().min(1).max(500)).max(20).default([]),
  requireClarification: z.boolean().default(false),
  requestId: z.string().min(1).max(128).optional().describe('Replay key for starting this review'),
}).strict();

export const reviewReport = z.object({
  summary: z.string().trim().min(1).max(4_000),
  options: z.array(z.object({
    name: z.string().min(1).max(200),
    tradeoffs: z.string().min(1).max(2_000),
  })).min(2).max(8),
  recommendation: z.string().min(1).max(4_000),
  validation: z.array(z.string().min(1).max(1_000)).min(1).max(12),
}).strict();

export const clarificationSchema = {
  type: 'object' as const,
  properties: { priority: { type: 'string' as const, minLength: 1, maxLength: 500 } },
  required: ['priority'],
};

export const reviewEvent = 'architecture.review.completed';
export const taskCapability = 'io.modelcontextprotocol/tasks';
export const eventCapability = 'io.modelcontextprotocol/events';
const pollIntervalMs = 1_000;
const taskTtlMs = 7 * 24 * 60 * 60 * 1_000;
const leaseMs = 95_000;
const workTimeoutMs = 75_000;
const maxOpenTasks = 50;

type ReviewInput = z.output<typeof reviewInput>;
type ReviewReport = z.output<typeof reviewReport>;
type TaskStatus = 'working' | 'input_required' | 'completed' | 'failed' | 'cancelled';
type TextResult = {
  content: [{ type: 'text'; text: string }];
  structuredContent?: ReviewReport;
  isError?: true;
};

type ReviewRow = {
  id: string;
  owner: string;
  input: string;
  status: TaskStatus;
  created: number;
  updated: number;
  priority: string | null;
  result: string | null;
  lease: string | null;
  attempts: number;
};

type EventRow = { sequence: number; task_id: string; occurred: number };
export type ReviewProvider = (input: ReviewInput, priority: string | null, signal: AbortSignal) => Promise<unknown>;

export class ReviewFault extends Error {
  constructor(readonly code: number, message: string, readonly data?: Record<string, unknown>) {
    super(message);
  }
}

function reportResult(report: ReviewReport): TextResult {
  const options = report.options.map(option => `- **${option.name}** — ${option.tradeoffs}`).join('\n');
  const validation = report.validation.map(step => `- ${step}`).join('\n');
  const text = `## Summary\n${report.summary}\n\n## Options\n${options}\n\n## Recommendation\n${report.recommendation}\n\n## Validation\n${validation}`;
  return { content: [{ type: 'text', text }], structuredContent: report };
}

export class ArchitectureReviews {
  private readonly db: DatabaseSync;
  private readonly cursorKey: string;
  private timer?: ReturnType<typeof setInterval>;
  private active?: { id: string; controller: AbortController };
  private worker?: Promise<void>;
  private nextCleanup = 0;
  private stopped = false;

  constructor(filename: string, private readonly provider: ReviewProvider) {
    mkdirSync(dirname(filename), { recursive: true });
    this.db = new DatabaseSync(filename);
    this.db.exec(`
      PRAGMA busy_timeout = 5000;
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS architecture_reviews (
        id TEXT PRIMARY KEY, owner TEXT NOT NULL, request_key TEXT, input TEXT NOT NULL,
        status TEXT NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL,
        priority TEXT, result TEXT, lease TEXT, lease_until INTEGER NOT NULL DEFAULT 0,
        attempts INTEGER NOT NULL DEFAULT 0, UNIQUE(owner, request_key)
      );
      CREATE INDEX IF NOT EXISTS review_ready ON architecture_reviews(status, lease_until, created);
      CREATE TABLE IF NOT EXISTS review_events (
        sequence INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT NOT NULL,
        task_id TEXT NOT NULL UNIQUE, occurred INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS review_event_owner ON review_events(owner, sequence);
      CREATE TABLE IF NOT EXISTS review_event_watermarks (owner TEXT PRIMARY KEY, sequence INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS review_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    `);
    this.db.prepare("INSERT OR IGNORE INTO review_settings VALUES ('cursor_key', ?)").run(randomBytes(32).toString('hex'));
    this.cursorKey = (this.db.prepare("SELECT value FROM review_settings WHERE key = 'cursor_key'").get() as { value: string }).value;
  }

  start() {
    if (this.timer || this.stopped) return;
    this.timer = setInterval(() => this.kick(), 500);
    this.timer.unref();
    this.kick();
  }

  async close() {
    if (this.stopped) return;
    this.stopped = true;
    clearInterval(this.timer);
    this.active?.controller.abort();
    await this.worker;
    this.db.close();
  }

  async immediate(input: ReviewInput, signal: AbortSignal) {
    if (input.requireClarification) {
      throw new ReviewFault(-32021, 'This review requires task elicitation', {
        requiredCapabilities: { elicitation: { form: {} }, extensions: { [taskCapability]: {} } },
      });
    }
    return this.runProvider(input, null, AbortSignal.any([signal, AbortSignal.timeout(workTimeoutMs)]));
  }

  create(owner: string, input: ReviewInput) {
    const id = randomUUID();
    const now = Date.now();
    const { requestId, ...work } = input;
    const payload = JSON.stringify(work);
    const initialStatus = input.requireClarification ? 'input_required' : 'working';
    const row = this.db.prepare(`
      INSERT INTO architecture_reviews (id, owner, request_key, input, status, created, updated)
      SELECT ?, ?, ?, ?, ?, ?, ? WHERE (
        SELECT COUNT(*) FROM architecture_reviews
        WHERE owner = ? AND status IN ('working', 'input_required') AND created >= ?
      ) < ? ON CONFLICT(owner, request_key) DO NOTHING RETURNING *
    `).get(id, owner, requestId ?? null, payload, initialStatus, now, now, owner, now - taskTtlMs, maxOpenTasks) as ReviewRow | undefined;
    const task = row ?? this.db.prepare('SELECT * FROM architecture_reviews WHERE owner = ? AND request_key = ?')
      .get(owner, requestId ?? null) as ReviewRow | undefined;
    if (!task) throw new ReviewFault(-32603, 'Too many active architecture review tasks');
    if (task.created < now - taskTtlMs) throw new ReviewFault(-32602, 'Review request ID has expired');
    if (task.input !== payload) throw new ReviewFault(-32602, 'Request ID is already in use for different review inputs');
    this.kick();
    return this.metadata(task);
  }

  get(owner: string, id: string) {
    const row = this.read(owner, id);
    const task = this.metadata(row);
    if (row.status === 'completed') {
      const result = JSON.parse(row.result!) as TextResult;
      if (!result.isError) return { ...task, result };
    }
    if (row.status === 'failed' || row.status === 'completed') {
      return { ...task, status: 'failed' as const, error: { code: -32603, message: 'Review could not be completed' } };
    }
    if (row.status !== 'input_required') return task;
    return {
      ...task,
      inputRequests: {
        priority: {
          method: 'elicitation/create',
          params: { mode: 'form', message: 'Which constraint or outcome should this architecture review prioritize?', requestedSchema: clarificationSchema },
        },
      },
    };
  }

  update(owner: string, id: string, response: unknown) {
    if (this.read(owner, id).status !== 'input_required' || response === undefined) return;
    const answer = z.union([
      z.object({ action: z.literal('accept'), content: z.object({ priority: z.string().trim().min(1).max(500) }).strict() }),
      z.object({ action: z.enum(['decline', 'cancel']) }),
    ]).safeParse(response);
    if (!answer.success) throw new ReviewFault(-32602, 'Invalid priority response');
    if (answer.data.action !== 'accept') {
      this.cancel(owner, id);
      return;
    }
    this.db.prepare(`UPDATE architecture_reviews SET priority = ?, status = 'working', updated = ?
      WHERE owner = ? AND id = ? AND status = 'input_required'`).run(answer.data.content.priority, Date.now(), owner, id);
    this.kick();
  }

  cancel(owner: string, id: string) {
    this.read(owner, id);
    const changed = this.db.prepare(`UPDATE architecture_reviews SET status = 'cancelled', updated = ?, lease = NULL
      WHERE owner = ? AND id = ? AND status IN ('working', 'input_required')`).run(Date.now(), owner, id);
    if (changed.changes && this.active?.id === id) this.active.controller.abort();
  }

  poll(owner: string, cursor: string | null, maxEvents: number, maxAgeMs?: number) {
    const latest = this.db.prepare('SELECT COALESCE(MAX(sequence), 0) AS sequence FROM review_events WHERE owner = ?')
      .get(owner) as { sequence: number };
    const watermark = this.db.prepare('SELECT sequence FROM review_event_watermarks WHERE owner = ?')
      .get(owner) as { sequence: number } | undefined;
    const retainedFloor = watermark?.sequence ?? 0;
    const end = Math.max(latest.sequence, retainedFloor);
    if (cursor === null) return { events: [], cursor: this.cursor(owner, end), hasMore: false, truncated: false, nextPollMs: pollIntervalMs };
    const from = this.parseCursor(owner, cursor);
    if (from > end) throw new ReviewFault(-32602, 'Invalid event cursor');
    const cutoff = Date.now() - Math.min(maxAgeMs ?? taskTtlMs, taskTtlMs);
    const skipped = this.db.prepare('SELECT COALESCE(MAX(sequence), 0) AS sequence FROM review_events WHERE owner = ? AND occurred < ?')
      .get(owner, cutoff) as { sequence: number };
    const floor = Math.max(retainedFloor, skipped.sequence);
    const rows = this.db.prepare(`
      SELECT sequence, task_id, occurred FROM review_events
      WHERE owner = ? AND sequence > ? AND occurred >= ? ORDER BY sequence LIMIT ?
    `).all(owner, Math.max(from, floor), cutoff, maxEvents + 1) as EventRow[];
    const events = rows.slice(0, maxEvents).map(row => ({
      eventId: row.task_id,
      name: reviewEvent,
      timestamp: new Date(row.occurred).toISOString(),
      data: { taskId: row.task_id },
    }));
    return {
      events,
      cursor: this.cursor(owner, rows[Math.min(rows.length, maxEvents) - 1]?.sequence ?? Math.max(from, floor)),
      hasMore: rows.length > maxEvents,
      truncated: from < floor,
      nextPollMs: pollIntervalMs,
    };
  }

  private cursor(owner: string, sequence: number) {
    const position = sequence.toString(36);
    const signature = createHmac('sha256', this.cursorKey).update(JSON.stringify([owner, reviewEvent, position])).digest('base64url');
    return `${position}.${signature}`;
  }

  private parseCursor(owner: string, cursor: string) {
    const sequence = parseInt(cursor.split('.')[0], 36);
    if (Number.isSafeInteger(sequence) && sequence >= 0) {
      const actual = Buffer.from(cursor);
      const expected = Buffer.from(this.cursor(owner, sequence));
      if (actual.length === expected.length && timingSafeEqual(actual, expected)) return sequence;
    }
    throw new ReviewFault(-32602, 'Invalid event cursor');
  }

  private read(owner: string, id: string) {
    const task = this.db.prepare('SELECT * FROM architecture_reviews WHERE id = ? AND owner = ? AND created >= ?')
      .get(id, owner, Date.now() - taskTtlMs) as ReviewRow | undefined;
    if (!task) throw new ReviewFault(-32602, 'Unknown task');
    return task;
  }

  private metadata(row: ReviewRow) {
    const statusMessage = row.status === 'input_required' ? 'Waiting for a review priority'
      : row.status === 'working' ? 'Architecture review queued or running'
      : undefined;
    return {
      taskId: row.id, status: row.status, createdAt: new Date(row.created).toISOString(),
      lastUpdatedAt: new Date(row.updated).toISOString(), ttlMs: taskTtlMs, pollIntervalMs,
      ...(statusMessage ? { statusMessage } : {}),
    };
  }

  private kick() {
    if (this.stopped || this.worker) return;
    this.worker = this.work().catch(() => {
      console.error('Architecture review worker could not access its queue');
    }).finally(() => {
      this.worker = undefined;
    });
  }

  private async work() {
    const now = Date.now();
    const expiry = now - taskTtlMs;
    if (now >= this.nextCleanup) this.cleanup(now, expiry);
    this.db.prepare(`UPDATE architecture_reviews SET status = 'failed', updated = ?, lease = NULL
      WHERE status = 'working' AND attempts >= 3 AND lease_until <= ?`).run(now, now);
    const lease = randomUUID();
    const row = this.db.prepare(`UPDATE architecture_reviews SET lease = ?, lease_until = ?, attempts = attempts + 1, updated = ?
      WHERE id = (SELECT id FROM architecture_reviews WHERE status = 'working' AND lease_until <= ? AND created >= ?
        ORDER BY created LIMIT 1) RETURNING *`).get(lease, now + leaseMs, now, now, expiry) as ReviewRow | undefined;
    if (!row) return;
    const controller = new AbortController();
    this.active = { id: row.id, controller };
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(workTimeoutMs)]);
      const result = await this.runProvider(reviewInput.parse(JSON.parse(row.input)), row.priority, signal);
      if (!this.stopped && !controller.signal.aborted) this.commit(row, lease, result);
    } finally {
      this.active = undefined;
      this.db.prepare('UPDATE architecture_reviews SET lease = NULL, lease_until = 0, attempts = attempts - ? WHERE id = ? AND lease = ?')
        .run(this.stopped ? 1 : 0, row.id, lease);
    }
  }

  private cleanup(now: number, expiry: number) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      this.db.prepare(`
        INSERT INTO review_event_watermarks SELECT owner, MAX(sequence) FROM review_events WHERE occurred < ? GROUP BY owner
        ON CONFLICT(owner) DO UPDATE SET sequence = MAX(excluded.sequence, review_event_watermarks.sequence)
      `).run(expiry);
      this.db.prepare('DELETE FROM review_events WHERE occurred < ?').run(expiry);
      this.db.prepare('DELETE FROM architecture_reviews WHERE created < ?').run(expiry);
      this.db.exec('COMMIT');
      this.nextCleanup = now + 60_000;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  private async runProvider(input: ReviewInput, priority: string | null, signal: AbortSignal): Promise<TextResult> {
    try {
      signal.throwIfAborted();
      const report = reviewReport.parse(await this.provider(input, priority, signal));
      signal.throwIfAborted();
      return reportResult(report);
    } catch {
      return { content: [{ type: 'text', text: 'The architecture review provider did not return a valid report.' }], isError: true };
    }
  }

  private commit(row: ReviewRow, lease: string, result: TextResult) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const now = Date.now();
      const updated = this.db.prepare(`UPDATE architecture_reviews SET status = ?, result = ?, updated = ?, lease = NULL
        WHERE id = ? AND status = 'working' AND lease = ?`).run(
          result.isError ? 'failed' : 'completed', result.isError ? null : JSON.stringify(result), now, row.id, lease
        );
      if (updated.changes && !result.isError) {
        this.db.prepare('INSERT INTO review_events (owner, task_id, occurred) VALUES (?, ?, ?)').run(row.owner, row.id, now);
      }
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }
}
