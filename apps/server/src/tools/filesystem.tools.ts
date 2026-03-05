import { Injectable } from '@nestjs/common';
import { tool } from 'ai';
import { z } from 'zod';
import type { ToolSet } from 'ai';
import type { DeepAgentState, BackendProtocol, BackendFactory, EventCallback } from '../types';

export interface FilesystemToolOptions {
  backend: BackendProtocol | BackendFactory;
  onEvent?: EventCallback;
  toolResultEvictionLimit?: number;
}

/** Resolve backend — if factory, call it with state; otherwise use directly. */
function resolveBackend(backend: BackendProtocol | BackendFactory, state: DeepAgentState): BackendProtocol {
  return typeof backend === 'function' ? backend(state) : backend;
}

/** Create all filesystem tools as a ToolSet. */
export function createFilesystemTools(state: DeepAgentState, options: FilesystemToolOptions): ToolSet {
  const backend = resolveBackend(options.backend, state);
  return {
    ls: createLsTool(state, backend, options.onEvent),
    read_file: createReadFileTool(state, backend, options.toolResultEvictionLimit, options.onEvent),
    write_file: createWriteFileTool(state, backend, options.onEvent),
    edit_file: createEditFileTool(state, backend, options.onEvent),
    glob: createGlobTool(state, backend, options.onEvent),
    grep: createGrepTool(state, backend, options.toolResultEvictionLimit, options.onEvent),
  };
}

// ─── Individual tool creators (stubs — implement one at a time) ─────────────

export function createLsTool(
  state: DeepAgentState,
  backend: BackendProtocol | BackendFactory,
  onEvent?: EventCallback
) {
  const resolvedBackend = resolveBackend(backend, state);
  return tool({
    description: 'List files and directories in a directory. Paths are relative to the working directory.',
    inputSchema: z.object({
      path: z.string().default('.').describe('Directory path to list (default: current directory)'),
    }),
    execute: async ({ path }) => {
      const infos = await resolvedBackend.lsInfo(path || '.');

      if (onEvent) {
        onEvent({ type: 'ls', path: path || '.', count: infos.length });
      }

      if (infos.length === 0) {
        return `No files found in ${path}`;
      }

      const lines: string[] = [];
      for (const info of infos) {
        if (info.is_dir) {
          lines.push(`${info.path} (directory)`);
        } else {
          const size = info.size ? ` (${info.size} bytes)` : '';
          lines.push(`${info.path}${size}`);
        }
      }
      return lines.join('\n');
    },
  });
}

export function createReadFileTool(
  state: DeepAgentState,
  backend: BackendProtocol | BackendFactory,
  evictionLimit?: number,
  onEvent?: EventCallback
) {
  const resolvedBackend = resolveBackend(backend, state);
  return tool({
    description: 'Read the contents of a file. Paths are relative to the working directory.',
    inputSchema: z.object({
      file_path: z.string().describe('Path to the file to read (e.g., "src/main.ts" or "./main.ts")'),
      offset: z.number().default(0).describe('Line offset to start reading from (0-indexed)'),
      limit: z.number().default(2000).describe('Maximum number of lines to read'),
    }),
    execute: async ({ file_path, offset, limit }) => {
      const content = await resolvedBackend.read(file_path, offset ?? 0, limit ?? 2000);

      if (onEvent) {
        const lineCount = content.split('\n').length;
        onEvent({ type: 'file-read', path: file_path, lines: lineCount });
      }

      return content;
    },
  });
}

export function createWriteFileTool(
  state: DeepAgentState,
  backend: BackendProtocol | BackendFactory,
  onEvent?: EventCallback
) {
  const resolvedBackend = resolveBackend(backend, state);
  return tool({
    description:
      'Write content to a new file. Returns an error if the file already exists. Paths are relative to the working directory.',
    inputSchema: z.object({
      file_path: z.string().describe('Path to the file to write (e.g., "src/main.ts" or "./main.ts")'),
      content: z.string().describe('Content to write to the file'),
    }),
    execute: async ({ file_path, content }) => {
      if (onEvent) {
        onEvent({ type: 'file-write-start', path: file_path, content });
      }

      const result = await resolvedBackend.write(file_path, content);

      if (result.error) {
        return result.error;
      }

      if (onEvent) {
        onEvent({ type: 'file-written', path: file_path, content });
      }

      return `Successfully wrote to '${file_path}'`;
    },
  });
}

export function createEditFileTool(
  state: DeepAgentState,
  backend: BackendProtocol | BackendFactory,
  onEvent?: EventCallback
) {
  const resolvedBackend = resolveBackend(backend, state);
  return tool({
    description:
      'Edit a file by replacing a specific string with a new string. Paths are relative to the working directory.',
    inputSchema: z.object({
      file_path: z.string().describe('Path to the file to edit (e.g., "src/main.ts" or "./main.ts")'),
      old_string: z.string().describe('String to be replaced (must match exactly)'),
      new_string: z.string().describe('String to replace with'),
      replace_all: z.boolean().default(false).describe('Whether to replace all occurrences'),
    }),
    execute: async ({ file_path, old_string, new_string, replace_all }) => {
      const result = await resolvedBackend.edit(file_path, old_string, new_string, replace_all ?? false);

      if (result.error) {
        return result.error;
      }

      if (onEvent) {
        onEvent({ type: 'file-edited', path: file_path, occurrences: result.occurrences ?? 0 });
      }

      return `Successfully replaced ${result.occurrences} occurrence(s) in '${file_path}'`;
    },
  });
}

export function createGlobTool(
  state: DeepAgentState,
  backend: BackendProtocol | BackendFactory,
  onEvent?: EventCallback
) {
  const resolvedBackend = resolveBackend(backend, state);
  return tool({
    description:
      'Find files matching a glob pattern (e.g., "**/*.py" for all Python files). Paths are relative to the working directory.',
    inputSchema: z.object({
      pattern: z.string().describe('Glob pattern (e.g., "*.py", "**/*.ts")'),
      path: z.string().default('.').describe('Base path to search from (default: current directory)'),
    }),
    execute: async ({ pattern, path }) => {
      const infos = await resolvedBackend.globInfo(pattern, path || '.');

      if (onEvent) {
        onEvent({ type: 'glob', pattern, count: infos.length });
      }

      if (infos.length === 0) {
        return `No files found matching pattern '${pattern}'`;
      }

      return infos.map((info) => info.path).join('\n');
    },
  });
}

export function createGrepTool(
  state: DeepAgentState,
  backend: BackendProtocol | BackendFactory,
  evictionLimit?: number,
  onEvent?: EventCallback
) {
  const resolvedBackend = resolveBackend(backend, state);
  return tool({
    description:
      'Search for a regex pattern in files. Returns matching files and line numbers. Paths are relative to the working directory.',
    inputSchema: z.object({
      pattern: z.string().describe('Regex pattern to search for'),
      path: z.string().default('.').describe('Base path to search from (default: current directory)'),
      glob: z.string().optional().nullable().describe('Optional glob pattern to filter files (e.g., "*.py")'),
    }),
    execute: async ({ pattern, path, glob }) => {
      const result = await resolvedBackend.grepRaw(pattern, path || '.', glob ?? null);

      if (typeof result === 'string') {
        if (onEvent) {
          onEvent({ type: 'grep', pattern, count: 0 });
        }
        return result;
      }

      if (onEvent) {
        onEvent({ type: 'grep', pattern, count: result.length });
      }

      if (result.length === 0) {
        return `No matches found for pattern '${pattern}'`;
      }

      const lines: string[] = [];
      let currentFile: string | null = null;
      for (const match of result) {
        if (match.path !== currentFile) {
          currentFile = match.path;
          lines.push(`\n${currentFile}:`);
        }
        lines.push(`  ${match.line}: ${match.text}`);
      }

      return lines.join('\n');
    },
  });
}

@Injectable()
export class FilesystemToolsService {}
