export interface StructuredAgentResult<T = unknown> {
  text: string;
  output?: T;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  state?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  messages?: any[];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function hasStructuredOutput<T>(result: any): result is StructuredAgentResult<T> {
  return result && typeof result === 'object' && 'output' in result;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function eventHasStructuredOutput<T>(event: any): event is { type: 'done'; output: T } {
  return event && event.type === 'done' && 'output' in event;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getStructuredOutput<T>(result: any): T | undefined {
  return hasStructuredOutput<T>(result) ? result.output : undefined;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getEventOutput<T>(event: any): T | undefined {
  return eventHasStructuredOutput<T>(event) ? event.output : undefined;
}
