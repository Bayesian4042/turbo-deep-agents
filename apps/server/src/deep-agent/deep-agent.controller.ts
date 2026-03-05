import { Body, Controller, Post, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { DeepAgentService } from './deep-agent.service';
import { ModelFactory } from './model.factory';
import { ChatRequestDto } from './dto/chat.dto';

@ApiTags('Deep Agent')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('deep-agent')
export class DeepAgentController {
  constructor(
    private readonly deepAgentService: DeepAgentService,
    private readonly modelFactory: ModelFactory
  ) {}

  @Post('chat')
  @ApiOperation({ summary: 'Stream a deep agent response in AI SDK Data Stream Protocol' })
  async chat(@Body() body: ChatRequestDto, @Res() res: Response) {
    return this.deepAgentService.execute(body.messages, res);
  }
}
