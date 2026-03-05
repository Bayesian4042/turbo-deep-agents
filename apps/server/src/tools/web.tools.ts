import { Injectable } from '@nestjs/common';
import type { DeepAgentState, BackendProtocol, BackendFactory, EventCallback } from '../types';

interface WebToolOptions {
  backend?: BackendProtocol | BackendFactory;
  onEvent?: EventCallback;
  toolResultEvictionLimit?: number;
  tavilyApiKey?: string;
  defaultTimeout?: number;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createWebSearchTool(_state: DeepAgentState, _options: WebToolOptions): any {
  // TODO: implement — requires TAVILY_API_KEY
  return null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createHttpRequestTool(_state: DeepAgentState, _options: WebToolOptions): any {
  // TODO: implement
  return null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createFetchUrlTool(_state: DeepAgentState, _options: WebToolOptions): any {
  // TODO: implement
  return null;
}

@Injectable()
export class WebToolsService {}
