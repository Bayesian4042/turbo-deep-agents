import type { TodoItem } from './core';

export interface FileData {
  /** Lines of text content */
  content: string[];
  /** ISO format timestamp of creation */
  created_at: string;
  /** ISO format timestamp of last modification */
  modified_at: string;
}

export interface FileInfo {
  path: string;
  is_dir?: boolean;
  size?: number;
  modified_at?: string;
}

export interface GrepMatch {
  path: string;
  line: number;
  text: string;
}

export interface WriteResult {
  success: boolean;
  error?: string;
  path?: string;
}

export interface EditResult {
  success: boolean;
  error?: string;
  path?: string;
  occurrences?: number;
}

export type FileOperationError = 'file_not_found' | 'permission_denied' | 'is_directory' | 'invalid_path';

export interface FileDownloadResponse {
  path: string;
  content: Uint8Array | null;
  error: FileOperationError | null;
}

export interface FileUploadResponse {
  path: string;
  error: FileOperationError | null;
}

export interface DeepAgentState {
  todos: TodoItem[];
  files: Record<string, FileData>;
}

export interface BackendProtocol {
  lsInfo(path: string): FileInfo[] | Promise<FileInfo[]>;
  read(filePath: string, offset?: number, limit?: number): string | Promise<string>;
  readRaw(filePath: string): FileData | Promise<FileData>;
  grepRaw(
    pattern: string,
    path?: string | null,
    glob?: string | null
  ): GrepMatch[] | string | Promise<GrepMatch[] | string>;
  globInfo(pattern: string, path?: string): FileInfo[] | Promise<FileInfo[]>;
  write(filePath: string, content: string): WriteResult | Promise<WriteResult>;
  edit(filePath: string, oldString: string, newString: string, replaceAll?: boolean): EditResult | Promise<EditResult>;
}

export type BackendFactory = (state: DeepAgentState) => BackendProtocol;

export interface ExecuteResponse {
  output: string;
  exitCode: number | null;
  truncated: boolean;
}

export interface SandboxBackendProtocol extends BackendProtocol {
  execute(command: string): Promise<ExecuteResponse>;
  readonly id: string;
  uploadFiles(files: Array<[string, Uint8Array]>): Promise<FileUploadResponse[]>;
  downloadFiles(paths: string[]): Promise<FileDownloadResponse[]>;
}

export function isSandboxBackend(backend: BackendProtocol): backend is SandboxBackendProtocol {
  return (
    typeof (backend as SandboxBackendProtocol).execute === 'function' &&
    typeof (backend as SandboxBackendProtocol).uploadFiles === 'function' &&
    typeof (backend as SandboxBackendProtocol).downloadFiles === 'function' &&
    typeof (backend as SandboxBackendProtocol).id === 'string'
  );
}
