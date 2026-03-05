import { Injectable } from '@nestjs/common';
import { tool } from 'ai';
import { z } from 'zod';
import type { DeepAgentState, TodoItem, EventCallback } from '../types';
import { createTodosChangedEvent } from '../utils/events';

const TodoItemSchema = z.object({
  id: z.string().describe('Unique identifier for the todo item'),
  content: z.string().max(100).describe('The description/content of the todo item (max 100 chars)'),
  status: z.enum(['pending', 'in_progress', 'completed', 'cancelled']).describe('The current status of the todo item'),
});

export function createTodosTool(state: DeepAgentState, onEvent?: EventCallback) {
  return tool({
    description: `Manage and plan tasks using a structured todo list. Use this tool for:
- Complex multi-step tasks (3+ steps)
- After receiving new instructions - capture requirements
- When starting tasks - mark as in_progress (only one at a time)
- After completing tasks - mark complete immediately

Task states: pending, in_progress, completed, cancelled

When merge=true, updates are merged with existing todos by id.
When merge=false, the new todos replace all existing todos.`,
    inputSchema: z.object({
      todos: z.array(TodoItemSchema).min(1).describe('Array of todo items to write'),
      merge: z.boolean().default(true).describe('Whether to merge with existing todos (true) or replace all (false)'),
    }),
    execute: ({ todos, merge }) => {
      if (merge) {
        const existingMap = new Map<string, TodoItem>(state.todos.map((t) => [t.id, t]));

        for (const todo of todos) {
          existingMap.set(todo.id, { ...existingMap.get(todo.id), ...todo });
        }

        state.todos = Array.from(existingMap.values());
      } else {
        state.todos = todos;
      }

      onEvent?.(createTodosChangedEvent([...state.todos]));

      const list = state.todos.map((t) => `- [${t.status}] ${t.id}: ${t.content}`).join('\n');
      return `Todo list updated successfully.\n\nCurrent todos:\n${list}`;
    },
  });
}

export const write_todos = createTodosTool;

@Injectable()
export class TodoToolsService {}
