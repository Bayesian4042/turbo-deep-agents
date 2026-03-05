import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { ExecuteToolsService } from './tools/execute.tools';
import { ToolsModule } from './tools/tools.module';
import { CheckpointerModule } from './checkpointer/checkpointer.module';
import { ServicesModule } from './services/services.module';
import { SkillsModule } from './skills/skills.module';
import { PromptsModule } from './prompts/prompts.module';
import { DeepAgentModule } from './deep-agent/deep-agent.module';
import { SubAgentsService } from './sub-agents/sub-agents.service';
import { SubAgentsModule } from './sub-agents/sub-agents.module';

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        transport: {
          targets: [
            {
              target: 'pino-pretty',
              options: {
                colorize: true,
                singleLine: false,
                translateTime: 'yyyy-mm-dd HH:MM:ss.l',
                hideObject: true,
                ignore: 'pid,hostname',
                messageFormat: '[{req.id}] {req.method} {req.url} - {msg}  {res.statusCode} {responseTime}',
              },
            },
          ],
        },
        redact: ['req.headers', 'res.headers'],
        level: 'debug',
      },
    }),
    AuthModule,
    PrismaModule,
    ToolsModule,
    CheckpointerModule,
    ServicesModule,
    SkillsModule,
    PromptsModule,
    DeepAgentModule,
    SubAgentsModule,
  ],
  controllers: [AppController],
  providers: [AppService, ExecuteToolsService, SubAgentsService],
})
export class AppModule {}
