import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthAccessGuard } from './auth-access.guard';
import { AuthController } from './auth.controller';
import { AuthCredentialsService } from './auth-credentials.service';
import { AuthIdentifierService } from './auth-identifier.service';
import { AuthRefreshTokenService } from './auth-refresh-token.service';
import { AuthSessionService } from './auth-session.service';
import {
  AuthIdentifierEntity,
  AuthRefreshTokenEntity,
  AuthSessionEntity,
  PasswordCredentialEntity,
} from './data';
import { OriginGuard } from './origin.guard';
import { PasswordCredentialService } from './password-credential.service';
import {
  AuthCookieService,
  CsrfTokenService,
  OpaqueTokenService,
  PasswordHasherService,
  PasswordPolicyService,
  TokenCryptoService,
} from './security';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AuthIdentifierEntity,
      PasswordCredentialEntity,
      AuthSessionEntity,
      AuthRefreshTokenEntity,
    ]),
  ],
  controllers: [AuthController],
  providers: [
    AuthAccessGuard,
    AuthCredentialsService,
    AuthIdentifierService,
    AuthRefreshTokenService,
    AuthSessionService,
    AuthCookieService,
    CsrfTokenService,
    OpaqueTokenService,
    PasswordCredentialService,
    PasswordHasherService,
    PasswordPolicyService,
    TokenCryptoService,
    { provide: APP_GUARD, useClass: OriginGuard },
    { provide: APP_GUARD, useExisting: AuthAccessGuard },
  ],
  exports: [
    AuthAccessGuard,
    AuthCredentialsService,
    AuthIdentifierService,
    AuthRefreshTokenService,
    AuthSessionService,
    AuthCookieService,
    CsrfTokenService,
    OpaqueTokenService,
    PasswordCredentialService,
    PasswordHasherService,
    PasswordPolicyService,
    TokenCryptoService,
  ],
})
export class AuthModule {}
