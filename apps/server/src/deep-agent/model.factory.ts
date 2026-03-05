import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import type { LanguageModel } from 'ai';
import { config } from '../common/config';

@Injectable()
export class ModelFactory {
  private readonly logger = new Logger(ModelFactory.name);

  async create(provider?: 'openai' | 'anthropic', model?: string): Promise<LanguageModel> {
    const resolvedProvider = provider ?? config.agent.provider;
    const resolvedModel = model ?? config.agent.model;

    this.logger.debug(`Creating model: ${resolvedProvider}/${resolvedModel}`);

    if (resolvedProvider === 'anthropic') {
      return this.createAnthropic(resolvedModel);
    }
    return this.createOpenAI(resolvedModel);
  }

  private async createOpenAI(model: string): Promise<LanguageModel> {
    const apiKey = config.agent.openaiApiKey;
    if (!apiKey) throw new InternalServerErrorException('OPENAI_API_KEY is not configured');

    try {
      const { createOpenAI } = await import('@ai-sdk/openai');
      return createOpenAI({ apiKey })(model);
    } catch {
      throw new InternalServerErrorException('@ai-sdk/openai is not installed. Run: pnpm add @ai-sdk/openai');
    }
  }

  private async createAnthropic(model: string): Promise<LanguageModel> {
    const apiKey = config.agent.anthropicApiKey;
    if (!apiKey) throw new InternalServerErrorException('ANTHROPIC_API_KEY is not configured');

    try {
      const { createAnthropic } = await import('@ai-sdk/anthropic');
      return createAnthropic({ apiKey })(model);
    } catch {
      throw new InternalServerErrorException('@ai-sdk/anthropic is not installed. Run: pnpm add @ai-sdk/anthropic');
    }
  }
}
