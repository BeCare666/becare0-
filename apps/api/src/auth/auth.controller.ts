import { Body, Controller, Get, HttpCode, Post, Req, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { Auth, CurrentUser, JwtUser } from '../common/auth';
import { ForgotDto, LoginDto, ResetDto } from './auth.dto';
import { AuthService } from './auth.service';

@Throttle({ default: { ttl: 60_000, limit: 30 } })
@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Throttle({ default: { ttl: 60_000, limit: 8 } })
  @HttpCode(200) @Post('login')
  login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) { return this.auth.login(dto, res); }

  @HttpCode(200) @Post('refresh')
  refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) { return this.auth.refresh(req, res); }

  @HttpCode(200) @Post('logout')
  logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) { return this.auth.logout(req, res); }

  @Throttle({ default: { ttl: 60_000, limit: 4 } })
  @HttpCode(200) @Post('forgot')
  forgot(@Body() dto: ForgotDto) { return this.auth.forgot(dto); }

  @Throttle({ default: { ttl: 60_000, limit: 8 } })
  @HttpCode(200) @Post('reset')
  reset(@Body() dto: ResetDto) { return this.auth.reset(dto); }

  @Auth() @Get('me')
  me(@CurrentUser() user: JwtUser) { return this.auth.me(user.sub); }
}
