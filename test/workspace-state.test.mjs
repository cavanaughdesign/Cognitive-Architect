import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const knowledgeModule = new URL(
  '../dist/knowledge/KnowledgeBase.js',
  import.meta.url
).href;
const todoModule = new URL('../dist/src/utils/TodoService.js', import.meta.url)
  .href;

test('legacy knowledge and todos import once, preserving state across processes', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'cognitive-state-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const knowledgeDir = join(dir, 'knowledge');
  const todosDir = join(dir, 'todos');
  await Promise.all([mkdir(knowledgeDir), mkdir(todosDir)]);
  const knowledgeFile = join(knowledgeDir, 'knowledge.json');
  const todosFile = join(todosDir, 'index.json');
  const timestamp = '2025-08-01T00:00:00.000Z';
  const legacyEntries = ['first', 'second'].map((id, i) => ({
    id,
    type: 'fact',
    content: id,
    metadata: {
      timestamp,
      source: 'legacy',
      confidence: 1,
      tags: ['old'],
      relationships: i ? [] : ['second'],
    },
  }));
  const legacyTodos = [
    {
      id: 'old-todo',
      content: 'Original ',
      status: 'pending',
      priority: 'high',
      created_at: timestamp,
      updated_at: timestamp,
    },
  ];
  const legacyKnowledge = JSON.stringify({ entries: legacyEntries });
  const legacyTodoText = JSON.stringify(legacyTodos);
  await Promise.all([
    writeFile(knowledgeFile, legacyKnowledge),
    writeFile(todosFile, legacyTodoText),
    writeFile(
      join(knowledgeDir, 'index.json'),
      JSON.stringify({ embeddings: { first: [1, 0], second: [0, 1] } })
    ),
    writeFile(
      join(knowledgeDir, 'embedding_cache.json'),
      JSON.stringify({
        cached: {
          text: 'legacy',
          embedding: [1, 0],
          timestamp: Date.now(),
          hash: 'cached',
        },
      })
    ),
  ]);
  const run = (source) =>
    execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `
    import assert from 'node:assert/strict';
    import { PersistentKnowledgeBase } from ${JSON.stringify(knowledgeModule)};
    import { TodoService } from ${JSON.stringify(todoModule)};
    const knowledge = new PersistentKnowledgeBase(${JSON.stringify(knowledgeDir)});
    const otherKnowledge = new PersistentKnowledgeBase(${JSON.stringify(knowledgeDir)});
    const todos = new TodoService(${JSON.stringify(todosDir)});
    const otherTodos = new TodoService(${JSON.stringify(todosDir)});
    ${source}
    process.exit(0);
  `,
      ],
      {
        cwd: dir,
        env: { ...process.env, CA_WORKFLOW_DB: join(dir, 'workspace.sqlite') },
        stdio: 'pipe',
        timeout: 15_000,
      }
    );
  run(`
    assert.equal(knowledge.getEntry('first').content, 'first');
    assert.equal(knowledge.getRelatedEntries('first')[0].id, 'second');
    assert.equal(knowledge.queryByEmbedding([1, 0])[0].id, 'first');
    assert.equal(knowledge.getEmbeddingCacheSize(), 1);
    assert.equal(otherKnowledge.getStats().totalEntries, 2);
    assert.equal(knowledge.deleteEntry('first'), true);
    assert.equal(otherKnowledge.getEntry('first'), undefined);
    const snapshot = otherKnowledge.snapshot('cutover', { alive: true });
    assert.equal(knowledge.getEntry(snapshot).content.data.alive, true);
    assert.equal((await todos.get('old-todo')).content, 'Original ');
    await todos.delete('old-todo');
    const first = await todos.create({ content: 'New' });
    const second = await otherTodos.create({ content: 'Another' });
    await todos.setStatus(first.id, 'in_progress');
    await assert.rejects(() => otherTodos.setStatus(second.id, 'in_progress'), { name: 'ConflictError' });
    await otherTodos.setInProgress(second.id, { autoPauseExisting: true });
  `);
  run(`
    assert.equal(knowledge.getEntry('first'), undefined);
    assert.equal((await knowledge.getAllEntries()).length, 2);
    assert.equal(await todos.get('old-todo'), null);
    assert.equal((await todos.list({status: 'in_progress'}))[0].content, 'Another');
  `);
  assert.equal(await readFile(knowledgeFile, 'utf8'), legacyKnowledge);
  assert.equal(await readFile(todosFile, 'utf8'), legacyTodoText);
});
