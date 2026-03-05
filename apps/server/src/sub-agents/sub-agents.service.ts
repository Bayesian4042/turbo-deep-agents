import { Injectable, NotFoundException } from '@nestjs/common';
import { EdaSubAgentUseCase } from './use-cases/eda-sub-agent.use-case';
import { tool } from 'ai';
import z from 'zod';

@Injectable()
export class SubAgentsService {
  getSubAgents() {
    return [
      {
        name: 'EdaSubAgent',
        description: 'A subagent for EDA',
        systemPrompt: 'You are a helpful assistant.',
      },
    ];
  }

  getSubAgent(name: string) {
    switch (name) {
      case 'EdaSubAgent':
        return {
          name: 'EdaSubAgent',
          description: 'A subagent for EDA',
          systemPrompt: 'You are a helpful assistant.',
          inputSchema: z.object({
            input: z.string(),
          }),
        };
      default:
        throw new NotFoundException(`Sub agent ${name} not found`);
    }
  }

  executeSubAgent(name: string, input: any) {
    return new EdaSubAgentUseCase().execute(input);
  }

  getSubAgentAsTool(name: string) {
    const subAgent = this.getSubAgent(name);
    return tool({
      title: name,
      description: subAgent.description,
      inputSchema: subAgent.inputSchema,
      execute: (input: any) => this.executeSubAgent(name, input),
    });
  }
}
