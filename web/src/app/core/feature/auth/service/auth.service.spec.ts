import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { API_ENDPOINTS, buildApiUrl } from '@core/api';
import { AuthStatus } from '../data';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('should have an unknown initial status', () => {
    expect(auth.status()).toBe(AuthStatus.Unknown);
    expect(auth.isAuthenticated()).toBe(false);
  });

  it('should authenticate the user after login', () => {
    auth
      .login({
        email: 'test@example.com',
        password: 'TestPassword2026!',
      })
      .subscribe();

    http.expectOne(buildApiUrl(API_ENDPOINTS.auth.login)).flush({
      code: 'api.auth.login.success',
      result: true,
      data: {
        accountId: 'account-1',
        email: 'test@example.com',
        authenticated: true,
      },
      validationErrors: [],
    });

    expect(auth.isAuthenticated()).toBe(true);
    expect(auth.session()?.accountId).toBe('account-1');
  });

  it('should restore an existing session', () => {
    auth.restoreSession().subscribe();

    http.expectOne(buildApiUrl(API_ENDPOINTS.account.me)).flush({
      code: 'api.account.me.success',
      result: true,
      data: {
        id: 'account-1',
        status: 'ACTIVE',
      },
      validationErrors: [],
    });

    expect(auth.isAuthenticated()).toBe(true);
  });

  it('should reject an expired session', () => {
    auth.restoreSession().subscribe();

    http.expectOne(buildApiUrl(API_ENDPOINTS.account.me)).flush(
      {
        code: 'api.auth.unauthorized',
        result: false,
        data: null,
        validationErrors: [],
      },
      {
        status: 401,
        statusText: 'Unauthorized',
      },
    );

    expect(auth.status()).toBe(AuthStatus.Unauthenticated);
    expect(auth.session()).toBeNull();
  });

  it('should clear the session after logout', () => {
    auth.logout().subscribe();

    http.expectOne(buildApiUrl(API_ENDPOINTS.auth.logout)).flush({
      code: 'api.auth.logout.success',
      result: true,
      data: {
        accountId: 'account-1',
        authenticated: false,
      },
      validationErrors: [],
    });

    expect(auth.isAuthenticated()).toBe(false);
    expect(auth.session()).toBeNull();
  });
});
