import type {
  CheckpointSavedEvent,
  CheckpointLoadedEvent,
  SubagentStartEvent,
  SubagentStepEvent,
  SubagentFinishEvent,
  TodosChangedEvent,
  TodoItem,
} from '../types';

export function createCheckpointSavedEvent(threadId: string, step: number): CheckpointSavedEvent {
  return { type: 'checkpoint-saved', threadId, step };
}

export function createCheckpointLoadedEvent(
  threadId: string,
  step: number,
  messagesCount: number
): CheckpointLoadedEvent {
  return { type: 'checkpoint-loaded', threadId, step, messagesCount };
}

export function createSubagentStartEvent(name: string, task: string): SubagentStartEvent {
  return { type: 'subagent-start', name, task };
}

export function createSubagentStepEvent(
  stepIndex: number,
  toolCalls: Array<{ toolName: string; args: any; result: any }>
): SubagentStepEvent {
  return { type: 'subagent-step', stepIndex, toolCalls };
}

export function createSubagentFinishEvent(name: string, result: string): SubagentFinishEvent {
  return { type: 'subagent-finish', name, result };
}

export function createTodosChangedEvent(todos: TodoItem[]): TodosChangedEvent {
  return { type: 'todos-changed', todos };
}
