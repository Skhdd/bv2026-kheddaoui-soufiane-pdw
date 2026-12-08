import {
  createParamDecorator,
  ExecutionContext,
  HttpStatus,
} from '@nestjs/common';

import { ApiCodeResponse, ApiException } from '@common/api';

import type { AuthenticatedRequest } from './auth-access.guard';
import type { AccessTokenClaims } from './security/token-crypto.service';

export const CurrentAuth = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AccessTokenClaims => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    if (!request.auth) {
      throw new ApiException({
        statusCode: HttpStatus.UNAUTHORIZED,
        code: ApiCodeResponse.AuthUnauthorized,
      });
    }

    return request.auth;
  },
);
