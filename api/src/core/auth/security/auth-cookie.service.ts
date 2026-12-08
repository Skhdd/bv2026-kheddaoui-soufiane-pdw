import { Injectable } from '@nestjs/common';
import type { CookieOptions, Request, Response } from 'express';

import { EnvService } from '@common/config';

@Injectable()
export class AuthCookieService {
  constructor(private readonly env: EnvService) {}

  get names() {
    const prefix = this.env.isProduction ? '__Host-' : '';

    return {
      access: `${prefix}hoos-access`,
      refresh: `${prefix}hoos-refresh`,
      csrf: `${prefix}hoos-csrf`,
    };
  }

  private get options(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.env.isProduction,
      sameSite: 'strict',
      path: '/',
    };
  }

  readCookie(request: Request, name: string): string | undefined {
    const cookies: unknown = request.cookies;

    if (typeof cookies !== 'object' || cookies === null) {
      return undefined;
    }

    const value = (cookies as Record<string, unknown>)[name];

    return typeof value === 'string' ? value : undefined;
  }

  setAccessToken(response: Response, token: string): void {
    response.cookie(this.names.access, token, {
      ...this.options,
      maxAge: this.env.accessTokenTtlSeconds * 1000,
    });
  }

  clearAccessToken(response: Response): void {
    response.clearCookie(this.names.access, this.options);
  }

  setRefreshToken(response: Response, token: string, expires?: Date): void {
    response.cookie(this.names.refresh, token, {
      ...this.options,
      expires,
    });
  }

  clearRefreshToken(response: Response): void {
    response.clearCookie(this.names.refresh, this.options);
  }

  setCsrfToken(response: Response, token: string, expires?: Date): void {
    response.cookie(this.names.csrf, token, {
      ...this.options,
      httpOnly: false,
      expires,
    });
  }

  clearCsrfToken(response: Response): void {
    response.clearCookie(this.names.csrf, {
      ...this.options,
      httpOnly: false,
    });
  }

  clearAuthCookies(response: Response): void {
    this.clearAccessToken(response);
    this.clearRefreshToken(response);
    this.clearCsrfToken(response);
  }
}
