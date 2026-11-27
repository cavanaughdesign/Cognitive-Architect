import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout } from 'node:timers/promises';
import { test } from 'node:test';
import { ArchitectureReviews, reviewInput } from '../dist/src/workflows/architecture-review.js';

const report = {
  summary: 'Queue placement determines how restart recovery works.',
  options: [
    { name: 'Embedded SQLite', tradeoffs: 'Simple single-machine operations' },
    { name: 'Shared database', tradeoffs: 'Requires networked coordination' },
  ],
  recommendation: 'Choose SQLite for a single machine.',
  validation: ['Submit a review and restart the worker.'],
};

async function waitFor(reviews, owner, taskId, status) {
  for (let attempt = 0; attempt < 30; attempt++) {
    const task = reviews.get(owner, taskId);
    if (task.status === status) return task;
    await setTimeout(50);
  }
  assert.fail(`Task did not become ${status}`);
}

test('resumes clarification across restart and replays one durable, owner-scoped completion', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'cognitive-review-'));
  const filename = join(dir, 'reviews.sqlite');
  const priorities = [];
  const provider = async (_input, priority) => {
    priorities.push(priority);
    return report;
  };
  let reviews = new ArchitectureReviews(filename, provider);
  t.after(async () => {
    await reviews.close();
    await rm(dir, { recursive: true, force: true });
  });
  const input = reviewInput.parse({ problem: 'Where should the queue live?', requireClarification: true, requestId: 'review-1' });
  const initial = reviews.poll('workspace-a', null, 50);
  const { taskId } = reviews.create('workspace-a', input);
  assert.equal(reviews.create('workspace-a', input).taskId, taskId);
  assert.throws(() => reviews.create('workspace-a', { ...input, problem: 'Different question' }), /already in use/);
  assert.throws(() => reviews.get('workspace-b', taskId), /Unknown task/);
  assert.throws(() => reviews.poll('workspace-b', initial.cursor, 50), /Invalid event cursor/);
  assert.equal(reviews.get('workspace-a', taskId).inputRequests.priority.method, 'elicitation/create');
  await reviews.close();

  reviews = new ArchitectureReviews(filename, provider);
  reviews.start();
  assert.equal(reviews.get('workspace-a', taskId).status, 'input_required');
  assert.throws(() => reviews.update('workspace-a', taskId, { action: 'accept', content: { priority: '' } }), /Invalid priority/);
  const answer = { action: 'accept', content: { priority: 'Restart recovery' } };
  reviews.update('workspace-a', taskId, answer);
  reviews.update('workspace-a', taskId, answer);
  const completed = await waitFor(reviews, 'workspace-a', taskId, 'completed');
  assert.deepEqual(completed.result.structuredContent, report);
  assert.deepEqual(priorities, ['Restart recovery']);
  await reviews.close();

  reviews = new ArchitectureReviews(filename, provider);
  const replay = reviews.poll('workspace-a', initial.cursor, 50);
  assert.equal(replay.events.length, 1);
  assert.deepEqual(replay.events[0].data, { taskId });
  assert.equal(reviews.poll('workspace-a', initial.cursor, 50).events[0].eventId, replay.events[0].eventId);
  assert.deepEqual(reviews.poll('workspace-a', replay.cursor, 50).events, []);
  assert.deepEqual(reviews.get('workspace-a', taskId).result.structuredContent, report);
});

test('cancellation wins over an in-flight provider and prevents a completion event', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'cognitive-review-'));
  const reviews = new ArchitectureReviews(join(dir, 'reviews.sqlite'), (_input, _priority, signal) =>
    new Promise((resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    }),
  );
  t.after(async () => {
    await reviews.close();
    await rm(dir, { recursive: true, force: true });
  });
  const before = reviews.poll('a', null, 50);
  const { taskId } = reviews.create('a', reviewInput.parse({ problem: 'Review a redesign' }));
  reviews.cancel('a', taskId);
  assert.equal(reviews.get('a', taskId).status, 'cancelled');
  assert.deepEqual(reviews.poll('a', before.cursor, 50).events, []);
});

test('provider failure persists as failed and never enters the completion feed', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'cognitive-review-'));
  const filename = join(dir, 'reviews.sqlite');
  const provider = async () => { throw new Error('private provider diagnostics'); };
  let reviews = new ArchitectureReviews(filename, provider);
  t.after(async () => {
    await reviews.close();
    await rm(dir, { recursive: true, force: true });
  });
  const before = reviews.poll('a', null, 50);
  const { taskId } = reviews.create('a', reviewInput.parse({ problem: 'Review a redesign' }));
  await waitFor(reviews, 'a', taskId, 'failed');
  await reviews.close();
  const db = new DatabaseSync(filename);
  try {
    assert.equal(db.prepare('SELECT status FROM architecture_reviews WHERE id = ?').get(taskId).status, 'failed');
    db.prepare("UPDATE architecture_reviews SET status = 'completed', result = ? WHERE id = ?")
      .run(JSON.stringify({ content: [{ type: 'text', text: 'old error result' }], isError: true }), taskId);
  } finally {
    db.close();
  }
  reviews = new ArchitectureReviews(filename, provider);
  const failure = reviews.get('a', taskId);
  assert.equal(failure.status, 'failed');
  assert.equal(failure.result, undefined);
  assert.match(failure.error.message, /could not be completed/i);
  assert.deepEqual(reviews.poll('a', before.cursor, 50).events, []);
});
