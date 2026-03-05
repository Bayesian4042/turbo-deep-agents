import { Module } from '@nestjs/common';
import { SubAgentsService } from './sub-agents.service';

@Module({
  providers: [SubAgentsService],
  exports: [SubAgentsService],
})
export class SubAgentsModule {}
