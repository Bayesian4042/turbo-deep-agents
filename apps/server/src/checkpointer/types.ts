import type { DeepAgentState } from '../types';
import type { ModelMessage } from 'ai';

export interface Checkpoint {
  threadId: string;
  step: number;
  messages: ModelMessage[];
  state: DeepAgentState;
  interrupt?: InterruptData;
  createdAt: string;
  updatedAt: string;
}

export interface InterruptData {
  toolCall: {
    toolCallId: string;
    toolName: string;
    args: unknown;
  };
  step: number;
}

export interface ResumeDecision {
  type: 'approve' | 'deny';
  modifiedArgs?: unknown;
}

export interface ResumeOptions {
  decisions: ResumeDecision[];
}

export interface BaseCheckpointSaver {
  save(checkpoint: Checkpoint): Promise<void>;
  load(threadId: string): Promise<Checkpoint | undefined>;
  list(): Promise<string[]>;
  delete(threadId: string): Promise<void>;
  exists(threadId: string): Promise<boolean>;
}

export interface CheckpointSaverOptions {
  namespace?: string;
}
