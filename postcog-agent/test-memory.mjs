import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { MemoryManager } from './dist/src/memory-system.js';

test('Postcog imports legacy memory once and shares the workspace SQLite file', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'postcog-memory-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const legacyPath = join(dir, 'postcog-memory.db');
  const targetPath = join(dir, 'architecture-reviews.sqlite');
  const legacy = new MemoryManager(dir, legacyPath);
  await legacy.initialize();
  await legacy.setSetting('legacy', 'original');
  await legacy.createTask({
    id: 'task-1',
    description: 'A migrated task',
    status: 'pending',
    priority: 'normal',
    createdBy: 'peer-a',
  });
  await legacy.createSession({
    sessionId: 'session-1',
    peerId: 'peer-a',
    active: true,
  });
  await legacy.close();
  const target = new DatabaseSync(targetPath);
  target.exec(
    "CREATE TABLE architecture_reviews(id TEXT PRIMARY KEY); INSERT INTO architecture_reviews VALUES ('review-1')"
  );
  target.close();

  const migrated = new MemoryManager(dir, targetPath);
  await migrated.initialize();
  try {
    assert.equal(await migrated.getSetting('legacy'), 'original');
    assert.equal(
      (await migrated.getTask('task-1')).description,
      'A migrated task'
    );
    assert.equal((await migrated.getSession('session-1')).active, true);
    await migrated.setSetting('legacy', 'updated');
  } finally {
    await migrated.close();
  }
  await migrated.initialize();
  try {
    assert.equal(await migrated.getSetting('legacy'), 'updated');
  } finally {
    await migrated.close();
  }
  const source = new DatabaseSync(legacyPath, { readOnly: true });
  const check = new DatabaseSync(targetPath, { readOnly: true });
  try {
    assert.equal(
      source.prepare("SELECT value FROM settings WHERE key = 'legacy'").get()
        .value,
      'original'
    );
    assert.equal(
      check.prepare('SELECT id FROM architecture_reviews').get().id,
      'review-1'
    );
    assert.equal(
      check.prepare('SELECT task_id FROM task_history').get().task_id,
      'task-1'
    );
  } finally {
    check.close();
    source.close();
  }
});
