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
  ],
  controllers: [AppController],
  providers: [AppService, ExecuteToolsService],
})
export class AppModule {}
