import { AuthService } from './auth.service';
import { GoogleAuthDto, LoginDto, RegisterDto } from './dto/auth.dto';
import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { Public } from './decorators/public.decorator';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from './decorators/user.decorator';
import { RequestUser } from './dto/request-user.dto';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('Auth')
@Controller('/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('password-register')
  @Public()
  async registerWithPassword(@Body() body: RegisterDto) {
    return this.authService.registerWithPassword(body);
  }

  @Post('password-login')
  @Public()
  async loginWithPassword(@Body() body: LoginDto) {
    return this.authService.loginWithPassword(body);
  }

  @Post('google')
  @Public()
  async googleAuth(@Body() body: GoogleAuthDto) {
    return this.authService.handleGoogleAuth(body.idToken);
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  async me(@CurrentUser() user: RequestUser) {
    return this.authService.me(user.id);
  }
}
