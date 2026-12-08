import {
  Body,
  Controller,
  ForbiddenException,
  Header,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiHeader,
  ApiProperty,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import type { Request, Response } from 'express';

import {
  ApiCodeResponse,
  ApiEnvelopeResponse,
  ApiErrorEnvelopeResponse,
  ApiException,
  ApiSuccessCode,
} from '@common/api';
import { AccountStatus } from '@core/account/data';

import { Public } from './auth-access.guard';
import { CurrentAuth } from './current-auth.decorator';
import type { AccessTokenClaims } from './security/token-crypto.service';
import { AuthCredentialsService } from './auth-credentials.service';
import { AuthRefreshTokenService } from './auth-refresh-token.service';
import { AuthSessionService } from './auth-session.service';
import { AuthCookieService, TokenCryptoService } from './security';

class RegisterRequestDto {
  @ApiProperty({ example: 'test@example.com', maxLength: 320 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsEmail({}, { message: 'api.auth.register.error.email.invalid' })
  @MaxLength(320, { message: 'api.auth.register.error.email.too-long' })
  email!: string;

  @ApiProperty({ format: 'password', writeOnly: true })
  @IsString({ message: 'api.auth.register.error.password.invalid' })
  @MinLength(1, { message: 'api.auth.register.error.password.required' })
  @MaxLength(1024, { message: 'api.auth.register.error.password.too-long' })
  password!: string;
}

class LoginRequestDto {
  @ApiProperty({ example: 'test@example.com', maxLength: 320 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsEmail({}, { message: 'api.auth.login.error.email.invalid' })
  @MaxLength(320, { message: 'api.auth.login.error.email.too-long' })
  email!: string;

  @ApiProperty({ format: 'password', writeOnly: true })
  @IsString({ message: 'api.auth.login.error.password.invalid' })
  @MinLength(1, { message: 'api.auth.login.error.password.required' })
  @MaxLength(1024, { message: 'api.auth.login.error.password.too-long' })
  password!: string;
}

class RegistrationResponseDto {
  @ApiProperty()
  accountId!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty({ enum: AccountStatus })
  status!: AccountStatus;

  @ApiProperty({ example: false })
  emailVerified!: boolean;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;
}

class LoginResponseDto {
  @ApiProperty()
  accountId!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty({ example: true })
  authenticated!: boolean;
}

class AuthSessionResponseDto {
  @ApiProperty()
  accountId!: string;

  @ApiProperty()
  authenticated!: boolean;
}

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly credentials: AuthCredentialsService,
    private readonly refreshTokens: AuthRefreshTokenService,
    private readonly sessions: AuthSessionService,
    private readonly tokens: TokenCryptoService,
    private readonly cookies: AuthCookieService,
  ) {}

  @Post('register')
  @Throttle({ global: { limit: 10, ttl: 60_000 } })
  @Public()
  @HttpCode(HttpStatus.CREATED)
  @Header('Cache-Control', 'no-store')
  @ApiSuccessCode(ApiCodeResponse.AuthRegistrationSuccess)
  @ApiEnvelopeResponse(RegistrationResponseDto, {
    status: HttpStatus.CREATED,
    code: ApiCodeResponse.AuthRegistrationSuccess,
  })
  @ApiErrorEnvelopeResponse({
    status: HttpStatus.CONFLICT,
    code: ApiCodeResponse.AuthEmailAlreadyUsed,
  })
  @ApiErrorEnvelopeResponse({
    status: HttpStatus.BAD_REQUEST,
    code: ApiCodeResponse.AuthPasswordPolicyInvalid,
  })
  register(@Body() body: RegisterRequestDto): Promise<RegistrationResponseDto> {
    return this.credentials.register(body.email, body.password);
  }

  @Post('login')
  @Throttle({ global: { limit: 10, ttl: 60_000 } })
  @Public()
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @ApiSuccessCode(ApiCodeResponse.AuthLoginSuccess)
  @ApiEnvelopeResponse(LoginResponseDto, {
    code: ApiCodeResponse.AuthLoginSuccess,
  })
  @ApiErrorEnvelopeResponse({
    status: HttpStatus.UNAUTHORIZED,
    code: ApiCodeResponse.AuthInvalidCredentials,
  })
  async login(
    @Body() body: LoginRequestDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<LoginResponseDto> {
    const result = await this.credentials.login(body.email, body.password);

    this.cookies.setAccessToken(response, result.accessToken);
    this.cookies.setRefreshToken(
      response,
      result.refreshToken,
      result.refreshExpiresAt,
    );
    this.cookies.setCsrfToken(
      response,
      result.csrfToken,
      result.refreshExpiresAt,
    );

    return {
      accountId: result.accountId,
      email: result.email,
      authenticated: true,
    };
  }

  @Post('refresh')
  @Throttle({ global: { limit: 30, ttl: 60_000 } })
  @Public()
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @ApiCookieAuth('refresh-cookie')
  @ApiHeader({ name: 'X-CSRF-Token', required: true })
  @ApiSuccessCode(ApiCodeResponse.AuthRefreshSuccess)
  @ApiEnvelopeResponse(AuthSessionResponseDto, {
    code: ApiCodeResponse.AuthRefreshSuccess,
  })
  @ApiErrorEnvelopeResponse({
    status: HttpStatus.UNAUTHORIZED,
    code: ApiCodeResponse.AuthRefreshInvalid,
  })
  @ApiErrorEnvelopeResponse({
    status: HttpStatus.FORBIDDEN,
    code: ApiCodeResponse.AuthCsrfInvalid,
  })
  async refresh(
    @Req() request: Request,
    @Headers('x-csrf-token') csrfHeader: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthSessionResponseDto> {
    const refreshToken = this.cookies.readCookie(
      request,
      this.cookies.names.refresh,
    );

    const csrfCookie = this.cookies.readCookie(
      request,
      this.cookies.names.csrf,
    );

    try {
      if (!refreshToken) {
        throw new UnauthorizedException('Refresh token manquant');
      }

      const rotated = await this.refreshTokens.rotate(
        refreshToken,
        csrfCookie,
        csrfHeader,
      );

      const session = await this.sessions.findActiveById(rotated.sessionId);

      if (!session) {
        throw new UnauthorizedException('Session invalide');
      }

      const accessToken = this.tokens.signAccessToken({
        accountId: rotated.accountId,
        sessionId: rotated.sessionId,
        accessVersion: rotated.accessVersion,
      });

      this.cookies.setAccessToken(response, accessToken);
      this.cookies.setRefreshToken(response, rotated.token, session.expiresAt);

      return {
        accountId: rotated.accountId,
        authenticated: true,
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        this.cookies.clearAuthCookies(response);

        throw new ApiException({
          statusCode: HttpStatus.UNAUTHORIZED,
          code: ApiCodeResponse.AuthRefreshInvalid,
        });
      }

      if (error instanceof ForbiddenException) {
        throw new ApiException({
          statusCode: HttpStatus.FORBIDDEN,
          code: ApiCodeResponse.AuthCsrfInvalid,
        });
      }

      throw error;
    }
  }

  @Post('logout')
  @Throttle({ global: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @ApiCookieAuth('access-cookie')
  @ApiHeader({ name: 'X-CSRF-Token', required: true })
  @ApiSuccessCode(ApiCodeResponse.AuthLogoutSuccess)
  @ApiEnvelopeResponse(AuthSessionResponseDto, {
    code: ApiCodeResponse.AuthLogoutSuccess,
  })
  @ApiErrorEnvelopeResponse({
    status: HttpStatus.UNAUTHORIZED,
    code: ApiCodeResponse.AuthUnauthorized,
  })
  @ApiErrorEnvelopeResponse({
    status: HttpStatus.FORBIDDEN,
    code: ApiCodeResponse.AuthCsrfInvalid,
  })
  async logout(
    @CurrentAuth() auth: AccessTokenClaims,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthSessionResponseDto> {
    await this.sessions.revoke(auth.sessionId);
    this.cookies.clearAuthCookies(response);

    return {
      accountId: auth.accountId,
      authenticated: false,
    };
  }

  @Post('logout-all')
  @Throttle({ global: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @ApiCookieAuth('access-cookie')
  @ApiHeader({ name: 'X-CSRF-Token', required: true })
  @ApiSuccessCode(ApiCodeResponse.AuthLogoutAllSuccess)
  @ApiEnvelopeResponse(AuthSessionResponseDto, {
    code: ApiCodeResponse.AuthLogoutAllSuccess,
  })
  @ApiErrorEnvelopeResponse({
    status: HttpStatus.UNAUTHORIZED,
    code: ApiCodeResponse.AuthUnauthorized,
  })
  @ApiErrorEnvelopeResponse({
    status: HttpStatus.FORBIDDEN,
    code: ApiCodeResponse.AuthCsrfInvalid,
  })
  async logoutAll(
    @CurrentAuth() auth: AccessTokenClaims,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthSessionResponseDto> {
    await this.sessions.revokeAll(auth.accountId);
    this.cookies.clearAuthCookies(response);

    return {
      accountId: auth.accountId,
      authenticated: false,
    };
  }
}
