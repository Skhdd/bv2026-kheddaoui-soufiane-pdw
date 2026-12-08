import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  HttpStatus,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';

import { ApiCodeResponse, ApiException } from '@common/api';

import { AuthSessionService } from './auth-session.service';
import {
  AuthCookieService,
  CsrfTokenService,
  OpaqueTokenService,
  TokenCryptoService,
} from './security';
import type { AccessTokenClaims } from './security/token-crypto.service';

export const PUBLIC_ROUTE = 'publicRoute';

export const Public = () => SetMetadata(PUBLIC_ROUTE, true);

export type AuthenticatedRequest = Request & {
  auth?: AccessTokenClaims;
};

@Injectable()
export class AuthAccessGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: TokenCryptoService,
    private readonly sessions: AuthSessionService,
    private readonly cookies: AuthCookieService,
    private readonly csrfTokens: CsrfTokenService,
    private readonly opaqueTokens: OpaqueTokenService,
  ) {}

  private unauthorized(): ApiException {
    return new ApiException({
      statusCode: HttpStatus.UNAUTHORIZED,
      code: ApiCodeResponse.AuthUnauthorized,
    });
  }

  private invalidCsrf(): ApiException {
    return new ApiException({
      statusCode: HttpStatus.FORBIDDEN,
      code: ApiCodeResponse.AuthCsrfInvalid,
    });
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(PUBLIC_ROUTE, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const token = this.cookies.readCookie(request, this.cookies.names.access);

    if (!token) {
      throw this.unauthorized();
    }

    let claims: AccessTokenClaims;

    try {
      claims = this.tokens.verifyAccessToken(token);
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw this.unauthorized();
      }

      throw error;
    }

    const session = await this.sessions.findActiveById(claims.sessionId);

    if (
      !session ||
      session.accountId !== claims.accountId ||
      session.accessVersion !== claims.accessVersion
    ) {
      throw this.unauthorized();
    }

    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) {
      const csrfCookie = this.cookies.readCookie(
        request,
        this.cookies.names.csrf,
      );

      try {
        this.csrfTokens.assertValid(
          session.id,
          csrfCookie,
          request.header('X-CSRF-Token'),
        );
      } catch (error) {
        if (error instanceof ForbiddenException) {
          throw this.invalidCsrf();
        }

        throw error;
      }

      if (
        !csrfCookie ||
        this.opaqueTokens.hash(csrfCookie) !== session.csrfTokenHash
      ) {
        throw this.invalidCsrf();
      }
    }

    request.auth = claims;

    return true;
  }
}
