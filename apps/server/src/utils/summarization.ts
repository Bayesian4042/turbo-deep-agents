import type { ModelMessage, LanguageModel } from 'ai';
import type { GenerationOptions, AdvancedAgentOptions } from '../types';

export interface SummarizationOptions {
  model: LanguageModel;
  tokenThreshold?: number;
  keepMessages?: number;
  generationOptions?: GenerationOptions;
  advancedOptions?: AdvancedAgentOptions;
}

/** Summarize conversation history if it exceeds the token threshold. */
export function summarizeIfNeeded(
  messages: ModelMessage[],
  _options: SummarizationOptions
): Promise<{ messages: ModelMessage[] }> {
  // TODO: implement summarization logic
  return Promise.resolve({ messages });
}
