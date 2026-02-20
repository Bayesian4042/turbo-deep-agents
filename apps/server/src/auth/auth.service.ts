import { JwtService } from '@nestjs/jwt';
import { Auth } from 'googleapis';
import { PrismaService } from 'src/prisma/prisma.service';
import { Injectable, Logger, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { google } from 'googleapis';
import { config } from 'src/common/config';
import * as bcrypt from 'bcrypt';
import { LoginDto, RegisterDto } from './dto/auth.dto';
import { UserRole } from '@repo/db';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private oauth2Client: Auth.OAuth2Client;

  constructor(
    private readonly prismaService: PrismaService,
    private readonly jwtService: JwtService
  ) {
    this.oauth2Client = new google.auth.OAuth2(
      config.google.clientId,
      config.google.clientSecret,
      config.google.callbackUrl
    );
  }

  async registerWithPassword(dto: RegisterDto) {
    const existingUser = await this.prismaService.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new BadRequestException('User with this email already exists');
    }

    let rolePermission = await this.prismaService.rolePermission.findFirst({
      where: { role: UserRole.USER },
    });

    if (!rolePermission) {
      rolePermission = await this.prismaService.rolePermission.create({
        data: {
          role: UserRole.USER,
          permissions: [],
        },
      });
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const user = await this.prismaService.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email: dto.email,
          name: dto.name,
          rolePermissionId: rolePermission.id,
        },
      });

      await tx.userAuth.create({
        data: {
          userId: newUser.id,
          password: hashedPassword,
        },
      });

      return newUser;
    });

    return this.generateToken(user);
  }

  async loginWithPassword(dto: LoginDto) {
    const user = await this.prismaService.user.findUnique({
      where: { email: dto.email },
      include: { userAuth: true },
    });

    if (!user || !user.userAuth) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.userAuth.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.generateToken(user);
  }

  private async generateToken(user: any) {
    const jwtPayload = {
      id: user.id,
      email: user.email,
      avatarUrl: user.avatarUrl,
      name: user.name,
      sub: user.id,
    };

    const token = await this.jwtService.signAsync(jwtPayload, {
      expiresIn: config.jwt.expiresIn,
    });

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatarUrl,
      },
    };
  }

  async handleGoogleAuth(idToken: string) {
    try {
      const ticket = await this.oauth2Client.verifyIdToken({
        idToken,
        audience: config.google.clientId,
      });

      const payload = ticket.getPayload();

      if (!payload) {
        throw new UnauthorizedException('Invalid google id token');
      }

      const { email } = payload;

      if (!email) {
        throw new UnauthorizedException('Invalid google id token');
      }

      const user = await this.prismaService.user.findFirst({
        where: {
          email,
        },
      });

      if (!user) {
        throw new UnauthorizedException('User access denied');
      }

      return this.generateToken(user);
    } catch (error) {
      this.logger.error(`error occured while verifying google id token: ${idToken}, ${error}`);
      throw new UnauthorizedException('Invalid google id token');
    }
  }

  async me(userId: string) {
    const user = await this.prismaService.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
    };
  }
}
