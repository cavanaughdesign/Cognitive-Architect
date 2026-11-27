import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function stateDatabasePath(): string {
  return resolve(
    process.env.CA_WORKFLOW_DB || 'data/architecture-reviews.sqlite'
  );
}

export function readLegacyJson<T>(file: string, fallback: T): T {
  try {
    return JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return fallback;
    throw new Error(`Unable to import legacy data from ${file}`, {
      cause: error,
    });
  }
}

export class WorkspaceState {
  private readonly db: DatabaseSync;

  constructor(
    private readonly scope: string,
    importLegacy: () => unknown
  ) {
    const filename = stateDatabasePath();
    mkdirSync(dirname(filename), { recursive: true });
    this.db = new DatabaseSync(filename);
    try {
      this.db.exec(`
        PRAGMA busy_timeout = 5000;
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS workspace_state (
          scope TEXT PRIMARY KEY,
          payload TEXT NOT NULL CHECK (json_valid(payload))
        );
      `);
      if (this.row() === undefined) {
        this.db
          .prepare(
            'INSERT OR IGNORE INTO workspace_state (scope, payload) VALUES (?, ?)'
          )
          .run(scope, JSON.stringify(importLegacy()));
      }
    } catch (error) {
      this.db.close();
      throw error;
    }
  }

  private row() {
    return this.db
      .prepare('SELECT payload FROM workspace_state WHERE scope = ?')
      .get(this.scope);
  }

  read(): string {
    return this.row()!.payload as string;
  }

  mutate<T>(operation: (current: string) => { next: string; result: T }): T {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const current = this.read();
      const { next, result } = operation(current);
      if (next !== current) {
        this.db
          .prepare('UPDATE workspace_state SET payload = ? WHERE scope = ?')
          .run(next, this.scope);
      }
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }
}
