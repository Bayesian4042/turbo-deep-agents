import type { LanguageModel, LanguageModelMiddleware, ToolSet, ToolLoopAgentSettings, StopCondition } from 'ai';
import type { BaseCheckpointSaver } from '../checkpointer/types';
import type { DeepAgentState, BackendProtocol, BackendFactory } from './backend';
import type { SubAgent, InterruptOnConfig } from './subagent';

export interface TodoItem {
  id: string;
  content: string;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
}

export type DeepAgentToolChoice = 'auto' | 'none' | 'required';

export interface PrepareStepArgs {
  stepNumber: number;
  messages: unknown[];
}

export interface PrepareStepResult {
  toolChoice?: DeepAgentToolChoice;
}

export type PrepareStepFunction = (
  params: PrepareStepArgs
) => Promise<PrepareStepResult | undefined> | PrepareStepResult | undefined;

export interface LoopControlOptions {
  stopWhen?: StopCondition<any> | StopCondition<any>[];
  prepareStep?: PrepareStepFunction;
  onStepFinish?: ToolLoopAgentSettings['onStepFinish'];
  onFinish?: ToolLoopAgentSettings['onFinish'];
}

export interface GenerationOptions {
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  topK?: number;
  frequencyPenalty?: number;
  presencePenalty?: number;
  seed?: number;
}

export interface AdvancedAgentOptions {
  [key: string]: unknown;
}

export interface AgentMemoryOptions {
  maxMessages?: number;
}

export interface SummarizationConfig {
  enabled: boolean;
  model?: LanguageModel;
  tokenThreshold?: number;
  keepMessages?: number;
}

export interface CreateDeepAgentParams {
  model: LanguageModel;
  middleware?: LanguageModelMiddleware | LanguageModelMiddleware[];
  tools?: ToolSet;
  systemPrompt?: string;
  subagents?: SubAgent[];
  backend?: BackendProtocol | BackendFactory;
  maxSteps?: number;
  includeGeneralPurposeAgent?: boolean;
  toolResultEvictionLimit?: number;
  enablePromptCaching?: boolean;
  summarization?: SummarizationConfig;
  interruptOn?: InterruptOnConfig;
  checkpointer?: BaseCheckpointSaver;
  skillsDir?: string;
  agentId?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  output?: { schema: any; description?: string };
  loopControl?: LoopControlOptions;
  generationOptions?: GenerationOptions;
  advancedOptions?: AdvancedAgentOptions;
}
