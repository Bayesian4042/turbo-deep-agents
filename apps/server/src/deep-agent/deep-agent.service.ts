import { Injectable } from '@nestjs/common';
import { convertToModelMessages, ToolLoopAgent, UIMessage } from 'ai';
import { openai } from '@ai-sdk/openai';
import { SubAgentsService } from '../sub-agents/sub-agents.service';
import { Response } from 'express';

@Injectable()
export class DeepAgentService {
  constructor(private readonly subAgentsService: SubAgentsService) {}

  async execute(messages: UIMessage[], res: Response) {
    const agent = new ToolLoopAgent({
      model: openai('gpt-4o'),
      // tools: [],
      instructions: 'You are a helpful assistant.',
      // maxSteps: 10,
      tools: {
        [this.subAgentsService.getSubAgentAsTool('EdaSubAgent').title as string]:
          this.subAgentsService.getSubAgentAsTool('EdaSubAgent'),
      },
    });

    const result = await agent.stream({
      messages: await convertToModelMessages(messages),
    });

    return result.pipeUIMessageStreamToResponse(res);
  }
}
