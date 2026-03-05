import type { TodoItem } from './core';
import type { DeepAgentState } from './backend';
import type { ModelMessage } from 'ai';
import type { ResumeOptions } from '../checkpointer/types';

export interface TextEvent {
  type: 'text';
  text: string;
}

export interface StepStartEvent {
  type: 'step-start';
  stepNumber: number;
}

export interface StepFinishEvent {
  type: 'step-finish';
  stepNumber: number;
  toolCalls: Array<{ toolName: string; args: unknown; result: unknown }>;
}

export interface ToolCallEvent {
  type: 'tool-call';
  toolName: string;
  toolCallId: string;
  args: unknown;
}

export interface ToolResultEvent {
  type: 'tool-result';
  toolName: string;
  toolCallId: string;
  result: unknown;
  isError?: boolean;
}

export interface TodosChangedEvent {
  type: 'todos-changed';
  todos: TodoItem[];
}

export interface FileWriteStartEvent {
  type: 'file-write-start';
  path: string;
  content: string;
}

export interface FileWrittenEvent {
  type: 'file-written';
  path: string;
  content: string;
}

export interface FileEditedEvent {
  type: 'file-edited';
  path: string;
  occurrences: number;
}

export interface FileReadEvent {
  type: 'file-read';
  path: string;
  lines: number;
}

export interface LsEvent {
  type: 'ls';
  path: string;
  count: number;
}

export interface GlobEvent {
  type: 'glob';
  pattern: string;
  count: number;
}

export interface GrepEvent {
  type: 'grep';
  pattern: string;
  count: number;
}

export interface ExecuteStartEvent {
  type: 'execute-start';
  command: string;
  sandboxId: string;
}

export interface ExecuteFinishEvent {
  type: 'execute-finish';
  command: string;
  exitCode: number | null;
  truncated: boolean;
  sandboxId: string;
}

export interface WebSearchStartEvent {
  type: 'web-search-start';
  query: string;
}

export interface WebSearchFinishEvent {
  type: 'web-search-finish';
  query: string;
  resultCount: number;
}

export interface HttpRequestStartEvent {
  type: 'http-request-start';
  url: string;
  method: string;
}

export interface HttpRequestFinishEvent {
  type: 'http-request-finish';
  url: string;
  statusCode: number;
}

export interface FetchUrlStartEvent {
  type: 'fetch-url-start';
  url: string;
}

export interface FetchUrlFinishEvent {
  type: 'fetch-url-finish';
  url: string;
  success: boolean;
}

export interface SubagentStartEvent {
  type: 'subagent-start';
  name: string;
  task: string;
}

export interface SubagentFinishEvent {
  type: 'subagent-finish';
  name: string;
  result: string;
}

export interface SubagentStepEvent {
  type: 'subagent-step';
  stepIndex: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  toolCalls: Array<{ toolName: string; args: any; result: any }>;
}

export interface TextSegmentEvent {
  type: 'text-segment';
  text: string;
}

export interface UserMessageEvent {
  type: 'user-message';
  content: string;
}

export interface DoneEvent {
  type: 'done';
  state: DeepAgentState;
  text?: string;
  messages?: ModelMessage[];
  output?: unknown;
}

export interface ErrorEvent {
  type: 'error';
  error: Error;
}

export interface ApprovalRequestedEvent {
  type: 'approval-requested';
  approvalId: string;
  toolCallId: string;
  toolName: string;
  args: unknown;
}

export interface ApprovalResponseEvent {
  type: 'approval-response';
  approvalId: string;
  approved: boolean;
}

export interface CheckpointSavedEvent {
  type: 'checkpoint-saved';
  threadId: string;
  step: number;
}

export interface CheckpointLoadedEvent {
  type: 'checkpoint-loaded';
  threadId: string;
  step: number;
  messagesCount: number;
}

export type DeepAgentEvent =
  | TextEvent
  | StepStartEvent
  | StepFinishEvent
  | ToolCallEvent
  | ToolResultEvent
  | TodosChangedEvent
  | FileWriteStartEvent
  | FileWrittenEvent
  | FileEditedEvent
  | FileReadEvent
  | LsEvent
  | GlobEvent
  | GrepEvent
  | ExecuteStartEvent
  | ExecuteFinishEvent
  | WebSearchStartEvent
  | WebSearchFinishEvent
  | HttpRequestStartEvent
  | HttpRequestFinishEvent
  | FetchUrlStartEvent
  | FetchUrlFinishEvent
  | SubagentStartEvent
  | SubagentFinishEvent
  | SubagentStepEvent
  | TextSegmentEvent
  | UserMessageEvent
  | ApprovalRequestedEvent
  | ApprovalResponseEvent
  | CheckpointSavedEvent
  | CheckpointLoadedEvent
  | DoneEvent
  | ErrorEvent;

export type EventCallback = (event: DeepAgentEvent) => void;

export interface ToolEventContext {
  emit: EventCallback;
}

export interface StreamWithEventsOptions {
  /** @deprecated Use messages instead */
  prompt?: string;
  maxSteps?: number;
  state?: DeepAgentState;
  messages?: ModelMessage[];
  abortSignal?: AbortSignal;
  threadId?: string;
  resume?: ResumeOptions;
  onApprovalRequest?: (request: {
    approvalId: string;
    toolCallId: string;
    toolName: string;
    args: unknown;
  }) => Promise<boolean>;
}
