import { Injectable } from '@nestjs/common';
import { tool } from 'ai';
import { z } from 'zod';
import type { SandboxBackendProtocol, EventCallback } from '../types';

const EXECUTE_TOOL_DESCRIPTION = `Execute a shell command in the sandbox environment.

Use this tool to:
- Run build commands (npm install, npm run build, bun install)
- Run tests (npm test, bun test, pytest)
- Execute scripts (node script.js, python script.py)
- Check system state (ls, cat, pwd, which)
- Install dependencies
- Run any shell command

The command runs in the sandbox's working directory. Commands have a timeout limit.

IMPORTANT:
- Always check the exit code to determine success (0 = success)
- Long-running commands may timeout
- Use && to chain commands that depend on each other
- Use ; to run commands sequentially regardless of success`;

export interface CreateExecuteToolOptions {
  backend: SandboxBackendProtocol;
  onEvent?: EventCallback;
  description?: string;
}

export function createExecuteTool(options: CreateExecuteToolOptions) {
  const { backend, onEvent, description } = options;

  return tool({
    description: description || EXECUTE_TOOL_DESCRIPTION,
    inputSchema: z.object({
      command: z.string().describe("The shell command to execute (e.g., 'npm install', 'ls -la', 'cat file.txt')"),
    }),
    execute: async ({ command }) => {
      onEvent?.({ type: 'execute-start', command, sandboxId: backend.id });

      const result = await backend.execute(command);

      onEvent?.({
        type: 'execute-finish',
        command,
        exitCode: result.exitCode,
        truncated: result.truncated,
        sandboxId: backend.id,
      });

      const parts: string[] = [];
      if (result.output) parts.push(result.output);

      if (result.exitCode === 0) {
        parts.push('\n[Exit code: 0 (success)]');
      } else if (result.exitCode !== null) {
        parts.push(`\n[Exit code: ${result.exitCode} (failure)]`);
      } else {
        parts.push('\n[Exit code: unknown (possibly timed out)]');
      }

      if (result.truncated) parts.push('[Output truncated due to size limit]');

      return parts.join('');
    },
  });
}

export const execute = createExecuteTool;

@Injectable()
export class ExecuteToolsService {}
