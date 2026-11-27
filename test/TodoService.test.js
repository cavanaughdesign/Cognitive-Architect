import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';
import { TodoService } from '../dist/src/utils/TodoService.js';
import { StartupInitializationManager } from '../dist/startup-initialization.js';
import { setStartupManagerInstance } from '../dist/tools/tool_wrappers.js';

describe('TodoService', () => {
  let todoService;

  before(async () => {
    const startupManager = new StartupInitializationManager({ enableTodoFeature: true });
    await startupManager.initialize();
    setStartupManagerInstance(startupManager);
    todoService = startupManager.getTodoService();
  }, { timeout: 5000 });

  it('should create a new todo', async () => {
    const todo = await todoService.create({
      content: 'Test todo',
      priority: 'high',
    });
    assert.ok('id' in todo);
    assert.equal(todo.content, 'Test todo');
    assert.equal(todo.priority, 'high');
  });
});
