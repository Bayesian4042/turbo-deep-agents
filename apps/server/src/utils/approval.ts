import type { ToolSet } from 'ai';
import type { InterruptOnConfig } from '../types';

/** Matches StreamWithEventsOptions.onApprovalRequest */
export type ApprovalCallback = (request: {
  approvalId: string;
  toolCallId: string;
  toolName: string;
  args: unknown;
}) => Promise<boolean>;

/** Mark tools that require approval based on the interruptOn config. */
export function applyInterruptConfig(tools: ToolSet, _interruptOn?: InterruptOnConfig): ToolSet {
  // TODO: implement interrupt config application
  return tools;
}

/** Wrap tools to intercept execution and request approval via callback. */
export function wrapToolsWithApproval(
  tools: ToolSet,
  _interruptOn: InterruptOnConfig | undefined,
  _onApprovalRequest: ApprovalCallback | undefined
): ToolSet {
  // TODO: implement approval wrapping
  return tools;
}
