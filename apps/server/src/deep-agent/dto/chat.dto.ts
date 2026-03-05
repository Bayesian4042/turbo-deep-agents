import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Max, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { UIMessage } from 'ai';

export class MessageDto {
  @ApiProperty({ description: 'Message role', enum: ['user', 'assistant', 'system'] })
  @IsIn(['user', 'assistant', 'system'])
  role: 'user' | 'assistant' | 'system';

  @ApiProperty({ description: 'Message content' })
  @IsString()
  content: string;
}

export class ChatDto {
  @ApiPropertyOptional({ description: 'User prompt (single turn). Use messages for multi-turn.' })
  @IsOptional()
  @IsString()
  prompt?: string;

  @ApiPropertyOptional({
    description: 'Conversation history for multi-turn. Takes precedence over prompt.',
    type: [MessageDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MessageDto)
  messages?: MessageDto[];

  @ApiPropertyOptional({ description: 'Thread ID for checkpoint persistence across turns' })
  @IsOptional()
  @IsString()
  threadId?: string;

  @ApiPropertyOptional({ description: 'Model provider override', enum: ['openai', 'anthropic'] })
  @IsOptional()
  @IsIn(['openai', 'anthropic'])
  provider?: 'openai' | 'anthropic';

  @ApiPropertyOptional({ description: 'Model name override (e.g. gpt-4o, claude-sonnet-4-5)' })
  @IsOptional()
  @IsString()
  model?: string;
}

export class ChatRequestDto {
  @ApiProperty({ description: 'The message content and metadata' })
  @IsNotEmpty()
  messages: UIMessage[];
}
