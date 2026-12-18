import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { CurrentUser, Public } from './auth.decorators.js';
import { type LoginInput, loginSchema } from './auth.schemas.js';
import { AuthService } from './auth.service.js';
import type { AuthUser } from './auth.types.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /** Máximo 5 intentos fallidos por cuenta cada 15 minutos (ver LoginAttempts). */
  @Public()
  @Post('login')
  @HttpCode(200)
  login(@Body({ schema: loginSchema }) input: LoginInput) {
    return this.auth.login(input);
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.auth.profile(user.userId, user.businessId);
  }
}
