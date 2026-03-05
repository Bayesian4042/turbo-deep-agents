import type { ToolSet, LanguageModel } from 'ai';
import type { GenerationOptions, AdvancedAgentOptions } from './core';

export interface DynamicApprovalConfig {
  shouldApprove?: (args: unknown) => boolean | Promise<boolean>;
}

export type InterruptOnConfig = Record<string, boolean | DynamicApprovalConfig>;

/**
 * Union type for builtin tool creator functions.
 * Populated with concrete types as tools are implemented.
 * TODO: Replace with typeof imports once individual tool creator functions are in place.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type BuiltinToolCreator = (...args: any[]) => any;

export type SubagentToolConfig = ToolSet | BuiltinToolCreator;

export interface SubAgent {
  name: string;
  description: string;
  systemPrompt: string;
  tools?: ToolSet | SubagentToolConfig[];
  model?: LanguageModel;
  interruptOn?: InterruptOnConfig;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  output?: { schema: any; description?: string };
  generationOptions?: GenerationOptions;
  advancedOptions?: AdvancedAgentOptions;
}
