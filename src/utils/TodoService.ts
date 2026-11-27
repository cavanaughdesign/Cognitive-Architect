import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { globalObservability } from '../observability/ObservabilitySystem.js';
import { readLegacyJson, WorkspaceState } from '../workflows/workspace-state.js';

// =============================================================================
// 🎯 ERROR CLASSES
// =============================================================================

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}

export class PersistenceError extends Error {
  constructor(message: string, public originalError?: Error) {
    super(message);
    this.name = 'PersistenceError';
  }
}

// =============================================================================
// 🎯 DOMAIN MODEL & INVARIANTS
// =============================================================================

export type TodoStatus = 'pending' | 'in_progress' | 'completed';
export type TodoPriority = 'high' | 'medium' | 'low';

export interface Todo {
  id: string;
  content: string;
  status: TodoStatus;
  priority: TodoPriority;
  created_at: string;
  updated_at: string;
  due_at?: string;
  tags?: string[];
  metadata?: Record<string, any>;
}

export interface CreateTodoOptions {
  content: string;
  priority?: TodoPriority;
  due_at?: string;
  tags?: string[];
  metadata?: Record<string, any>;
}

export interface UpdateTodoOptions {
  content?: string;
  priority?: TodoPriority;
  due_at?: string;
  tags?: string[];
  metadata?: Record<string, any>;
}

export interface ListTodoOptions {
  status?: TodoStatus;
  priority?: TodoPriority;
  tag?: string;
  limit?: number;
  sortBy?: 'created_at' | 'updated_at' | 'due_at' | 'priority' | 'content';
  sortOrder?: 'asc' | 'desc';
}

// =============================================================================
// ⚙️ SERVICE IMPLEMENTATION
// =============================================================================

export class TodoService {
  private filePath: string;
  private state?: WorkspaceState;
  private MAX_CONTENT_LENGTH = 1000;
  private MAX_TAGS = 10;
  private MAX_METADATA_SIZE = 1000; // in characters

  constructor(dataDir: string = 'data/todos') {
    this.filePath = path.resolve(dataDir, 'index.json');
  }

  private getStore(): WorkspaceState {
    return this.state ??= new WorkspaceState(`todos:${this.filePath}`, () => {
      const todos = readLegacyJson<Todo[]>(this.filePath, []);
      if (!Array.isArray(todos) || todos.some(todo => typeof todo?.id !== 'string') ||
          new Set(todos.map(todo => todo.id)).size !== todos.length) {
        throw new Error(`Invalid todo IDs in ${this.filePath}`);
      }
      return todos;
    });
  }

  private readTodos(): Todo[] {
    try {
      return JSON.parse(this.getStore().read()) as Todo[];
    } catch (error) {
      throw new PersistenceError('Failed to read todos from storage', error as Error);
    }
  }

  private mutateTodos<T>(operation: (todos: Todo[]) => T): T {
    try {
      return this.getStore().mutate(current => {
        const todos = JSON.parse(current) as Todo[];
        const result = operation(todos);
        return { next: JSON.stringify(todos), result };
      });
    } catch (error) {
      if (error instanceof NotFoundError || error instanceof ConflictError) throw error;
      throw new PersistenceError('Failed to write todos to storage', error as Error);
    }
  }

  private validateTodo(todo: CreateTodoOptions | UpdateTodoOptions): void {
    if (todo.content !== undefined) {
      if (typeof todo.content !== 'string' || todo.content.trim().length === 0) {
        throw new ValidationError('Content cannot be empty.');
      }
      if (todo.content.length > this.MAX_CONTENT_LENGTH) {
        throw new ValidationError(`Content exceeds maximum length of ${this.MAX_CONTENT_LENGTH} characters.`);
      }
      todo.content = this.sanitizeContent(todo.content);
    }

    if (todo.priority && !['high', 'medium', 'low'].includes(todo.priority)) {
      throw new ValidationError('Invalid priority. Must be high, medium, or low.');
    }

    if (todo.due_at) {
      if (isNaN(new Date(todo.due_at).getTime())) {
        throw new ValidationError('Invalid due_at date format.');
      }
    }

    if (todo.tags) {
      if (!Array.isArray(todo.tags) || todo.tags.some(tag => typeof tag !== 'string' || tag.trim().length === 0)) {
        throw new ValidationError('Tags must be an array of non-empty strings.');
      }
      if (todo.tags.length > this.MAX_TAGS) {
        throw new ValidationError(`Maximum of ${this.MAX_TAGS} tags allowed.`);
      }
      todo.tags = todo.tags.map(tag => this.sanitizeContent(tag));
    }

    if (todo.metadata) {
      const metadataString = JSON.stringify(todo.metadata);
      if (metadataString.length > this.MAX_METADATA_SIZE) {
        throw new ValidationError(`Metadata exceeds maximum size of ${this.MAX_METADATA_SIZE} characters.`);
      }
    }
  }

  private sanitizeContent(content: string): string {
    // Remove control characters and normalize whitespace
    return content.replace(/[\x00-\x1F\x7F]/g, '').replace(/\s+/g, ' ').trim();
  }

  public async create(options: CreateTodoOptions): Promise<Todo> {
    this.validateTodo(options);
    const now = new Date().toISOString();
    const newTodo: Todo = {
      id: uuidv4(),
      content: options.content,
      status: 'pending',
      priority: options.priority || 'medium',
      created_at: now,
      updated_at: now,
      ...options.due_at && { due_at: options.due_at },
      ...options.tags && { tags: options.tags },
      ...options.metadata && { metadata: options.metadata },
    };
    this.mutateTodos(todos => todos.push(newTodo));
    
    globalObservability.recordMetric('todos_created_total', 1, 'count');
    globalObservability.recordMetric('todos_open', 1, 'gauge'); // Increment open todos
    
    // Emit structured event
    // globalObservability.emit('todo.created', { todo: newTodo }); // Assuming an emit method exists or use a generic log
    
    return newTodo;
  }

  public async list(options: ListTodoOptions = {}): Promise<Todo[]> {
    let todos = this.readTodos();

    if (options.status) {
      todos = todos.filter(todo => todo.status === options.status);
    }
    if (options.priority) {
      todos = todos.filter(todo => todo.priority === options.priority);
    }
    if (options.tag) {
      todos = todos.filter(todo => todo.tags && todo.tags.includes(options.tag!));
    }

    if (options.sortBy) {
      todos.sort((a, b) => {
        let valA: any;
        let valB: any;

        switch (options.sortBy) {
          case 'created_at':
          case 'updated_at':
          case 'due_at':
            valA = new Date(a[options.sortBy] || 0).getTime();
            valB = new Date(b[options.sortBy] || 0).getTime();
            break;
          case 'priority':
            const priorityOrder = { high: 3, medium: 2, low: 1 };
            valA = priorityOrder[a.priority];
            valB = priorityOrder[b.priority];
            break;
          case 'content':
            valA = (a.content && typeof a.content === 'string') ? a.content.toLowerCase() : '';
        valB = (b.content && typeof b.content === 'string') ? b.content.toLowerCase() : '';
            break;
          default:
            return 0;
        }

        if (valA < valB) return options.sortOrder === 'desc' ? 1 : -1;
        if (valA > valB) return options.sortOrder === 'desc' ? -1 : 1;
        return 0;
      });
    }

    if (options.limit) {
      todos = todos.slice(0, options.limit);
    }

    return todos;
  }

  public async get(id: string): Promise<Todo | null> {
    const todos = this.readTodos();
    return todos.find(todo => todo.id === id) || null;
  }

  public async update(id: string, options: UpdateTodoOptions): Promise<Todo> {
    this.validateTodo(options);
    const updatedTodo = this.mutateTodos(todos => {
      const index = todos.findIndex(todo => todo.id === id);
      if (index === -1) {
        throw new NotFoundError(`Todo with ID ${id} not found.`);
      }

      const updatedTodo = { ...todos[index], ...options, updated_at: new Date().toISOString() };
      todos[index] = updatedTodo;
      return updatedTodo;
    });
    
    // globalObservability.emit('todo.updated', { todo: updatedTodo }); // Assuming an emit method exists or use a generic log
    
    return updatedTodo;
  }

  public async setStatus(id: string, status: TodoStatus): Promise<Todo> {
    const { todo, oldStatus } = this.mutateTodos(todos => {
      const index = todos.findIndex(todo => todo.id === id);
      if (index === -1) {
        throw new NotFoundError(`Todo with ID ${id} not found.`);
      }

      const todo = todos[index];

      // Invariant: Only 1 todo may be in_progress at a time.
      if (status === 'in_progress') {
        const inProgressTodo = todos.find(t => t.status === 'in_progress');
        if (inProgressTodo && inProgressTodo.id !== id) {
          throw new ConflictError(`Todo with ID ${inProgressTodo.id} is already in progress. Only one todo can be in progress at a time.`);
        }
      }

      const oldStatus = todo.status;
      todo.status = status;
      todo.updated_at = new Date().toISOString();
      todos[index] = todo;
      return { todo, oldStatus };
    });
    
    // Update gauges and counters based on status change
    if (oldStatus !== status) {
      if (oldStatus === 'in_progress') {
        globalObservability.recordMetric('todos_in_progress', -1, 'gauge');
      }
      if (oldStatus === 'completed') {
        globalObservability.recordMetric('todos_completed_total', -1, 'count');
      }
      if (oldStatus === 'pending') {
        globalObservability.recordMetric('todos_open', -1, 'gauge');
      }

      if (status === 'in_progress') {
        globalObservability.recordMetric('todos_in_progress', 1, 'gauge');
      } else if (status === 'completed') {
        globalObservability.recordMetric('todos_completed_total', 1, 'count');
      } else if (status === 'pending') {
        globalObservability.recordMetric('todos_open', 1, 'gauge');
      }
    }

    // globalObservability.emit('todo.status.changed', { todoId: id, oldStatus, newStatus: status }); // Assuming emit method
    
    return todo;
  }

  public async delete(id: string): Promise<void> {
    this.mutateTodos(todos => {
      const index = todos.findIndex(todo => todo.id === id);
      if (index === -1) throw new NotFoundError(`Todo with ID ${id} not found.`);
      todos.splice(index, 1);
    });
    
    globalObservability.recordMetric('todos_open', -1, 'gauge'); // Decrement open todos
    // globalObservability.emit('todo.deleted', { todoId: id }); // Assuming emit method
  }

  public async setInProgress(id: string, opts?: { autoPauseExisting?: boolean }): Promise<{ previous?: Todo; current: Todo }> {
    return this.mutateTodos(todos => {
      const index = todos.findIndex(todo => todo.id === id);
      if (index === -1) {
        throw new NotFoundError(`Todo with ID ${id} not found.`);
      }

      const currentTodo = todos[index];
      let previousInProgressTodo: Todo | undefined;

      const existingInProgressIndex = todos.findIndex(t => t.status === 'in_progress');
      if (existingInProgressIndex !== -1) {
        previousInProgressTodo = todos[existingInProgressIndex];
        if (previousInProgressTodo.id === id) {
          // Already in progress, no change needed
          return { current: currentTodo };
        }

        if (opts?.autoPauseExisting) {
          previousInProgressTodo.status = 'pending';
          previousInProgressTodo.updated_at = new Date().toISOString();
          todos[existingInProgressIndex] = previousInProgressTodo;
        } else {
          throw new ConflictError(`Todo with ID ${previousInProgressTodo.id} is already in progress. Set autoPauseExisting to true to automatically pause it.`);
        }
      }

      currentTodo.status = 'in_progress';
      currentTodo.updated_at = new Date().toISOString();
      todos[index] = currentTodo;

      // globalObservability.emit('todo.in_progress.set', { todoId: id, previousTodoId: previousInProgressTodo?.id }); // Assuming emit method

      return {
        previous: previousInProgressTodo,
        current: currentTodo
      };
    });
  }
}