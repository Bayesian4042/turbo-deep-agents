import { Module } from '@nestjs/common';
import { DeepAgentController } from './deep-agent.controller';
import { DeepAgentService } from './deep-agent.service';
import { ModelFactory } from './model.factory';
import { SubAgentsModule } from '../sub-agents/sub-agents.module';

@Module({
  controllers: [DeepAgentController],
  providers: [DeepAgentService, ModelFactory],
  imports: [SubAgentsModule],
  exports: [DeepAgentService],
})
export class DeepAgentModule {}
