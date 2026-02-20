import type { RequestHint } from '@repo/shared-types/types';
import type { Response } from 'express';
import type { RequestUser } from 'src/auth/dto/request-user.dto';
import type { ChatAgentInputDto, GetChatsQueryDto, UpdateChatDto } from '../dto/chat-agent.dto';
import type { ChatService } from './chat.service';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from 'src/auth/decorators/user.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RequestHints } from 'src/common/decorators/request-hint.decorator';
import { AbilitiesGuard } from 'src/casl/guards/abilities.guard';
import { CheckAbilities } from 'src/casl/decorators/check-abilities.decorator';
import 'multer';

@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@ApiTags('Agents')
@Controller('agents')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('transcript')
  @UseInterceptors(FileInterceptor('voice'))
  async createTranscript(@UploadedFile() file: Express.Multer.File) {
    return this.chatService.createTranscript(file);
  }

  @Post('chat')
  @ApiOperation({ summary: 'Create a new chat' })
  createChat(@CurrentUser() user: RequestUser) {
    return this.chatService.createChat(user?.id);
  }

  @Post('chat/:chatId')
  @ApiOperation({ summary: 'Chat with the AI agent' })
  async chat(
    @Body() body: ChatAgentInputDto,
    @Param('chatId') chatId: string,
    @CurrentUser() user: RequestUser,
    @RequestHints() requestHints: RequestHint,
    @Res() res: Response
  ) {
    return this.chatService.chat(chatId, body.message, user, res, requestHints);
  }

  @Get('chat/:chatId')
  @ApiOperation({ summary: 'Get chat' })
  getChat(@Param('chatId') chatId: string, @CurrentUser() user: RequestUser) {
    return this.chatService.getChat(user.id, chatId);
  }

  @Get('chat/:chatId/messages')
  @ApiOperation({ summary: 'Get chat with messages' })
  getChatWithMessages(@Param('chatId') chatId: string, @CurrentUser() user: RequestUser) {
    return this.chatService.getChatWithMessages(user.id, chatId);
  }

  @Get('chats')
  @ApiOperation({ summary: 'Get all chats' })
  @UseGuards(AbilitiesGuard)
  @CheckAbilities({ action: 'read', subject: 'Chat' })
  getChats(@Query() query: GetChatsQueryDto, @CurrentUser() user: RequestUser) {
    return this.chatService.getChats(user.id, query);
  }

  @Delete('chat/:chatId')
  @ApiOperation({ summary: 'Delete a chat' })
  @UseGuards(AbilitiesGuard)
  @CheckAbilities({ action: 'delete', subject: 'Chat' })
  deleteChat(@Param('chatId') chatId: string, @CurrentUser() user: RequestUser) {
    return this.chatService.deleteChat(user.id, chatId);
  }

  @Put('chat/:chatId')
  @ApiOperation({ summary: 'Update a chat' })
  @UseGuards(AbilitiesGuard)
  @CheckAbilities({ action: 'update', subject: 'Chat' })
  updateChat(@Param('chatId') chatId: string, @Body() body: UpdateChatDto, @CurrentUser() user: RequestUser) {
    return this.chatService.updateChat(user.id, chatId, body);
  }

  @Get('chats/public')
  @ApiOperation({ summary: 'Get all public chats for the user' })
  getPublicChatsForUser(@CurrentUser() user: RequestUser) {
    return this.chatService.getPublicChatsForUser(user.id);
  }
}
