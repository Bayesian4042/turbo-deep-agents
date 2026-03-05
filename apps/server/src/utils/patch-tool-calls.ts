import type { ModelMessage } from 'ai';

/** Patch dangling tool calls in conversation history to prevent AI SDK errors. */
export function patchToolCalls(messages: ModelMessage[]): ModelMessage[] {
  // TODO: implement patching logic
  return messages;
}
