import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '@auth/service';
import { AuthStatus } from '@auth/data';
import { CsrfTokenService } from '../service/csrf-token.service';
import { buildApiUrl } from '../utils/api-url.util';
import { apiCredentialsInterceptor } from './api-credentials.interceptor';
import { csrfInterceptor } from './csrf.interceptor';
import { refreshInterceptor } from './refresh.interceptor';

describe('RefreshInterceptor', () => {
  let http: HttpClient;
  let testing: HttpTestingController;
  let auth: AuthService;

  const accountUrl = buildApiUrl('/api/account/me');
  const refreshUrl = buildApiUrl('/api/auth/refresh');
  const loginUrl = buildApiUrl('/api/auth/login');

  const navigate = vi.fn().mockResolvedValue(true);

  function unauthorized(request: TestRequest, code = 'api.auth.unauthorized'): void {
    request.flush(
      {
        code,
        result: false,
        data: null,
        validationErrors: [],
      },
      { status: 401, statusText: 'Unauthorized' },
    );
  }

  function refreshSuccess(request: TestRequest): void {
    request.flush({
      code: 'api.auth.refresh.success',
      result: true,
      data: {
        accountId: 'account-1',
        authenticated: true,
      },
      validationErrors: [],
    });
  }

  beforeEach(() => {
    navigate.mockClear();

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(
          withInterceptors([apiCredentialsInterceptor, refreshInterceptor, csrfInterceptor]),
        ),
        provideHttpClientTesting(),
        {
          provide: CsrfTokenService,
          useValue: { read: () => 'csrf-test' },
        },
        {
          provide: Router,
          useValue: { url: '/', navigate, navigated: true },
        },
      ],
    });

    http = TestBed.inject(HttpClient);
    testing = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
  });

  afterEach(() => testing.verify());

  it('should refresh and retry an unauthorized request', () => {
    const callback = vi.fn();

    http.get(accountUrl).subscribe(callback);

    unauthorized(testing.expectOne(accountUrl));

    const refresh = testing.expectOne(refreshUrl);

    expect(refresh.request.method).toBe('POST');
    expect(refresh.request.withCredentials).toBe(true);
    expect(refresh.request.headers.get('X-CSRF-Token')).toBe('csrf-test');

    refreshSuccess(refresh);

    testing.expectOne(accountUrl).flush({ result: true });

    expect(callback).toHaveBeenCalledWith({ result: true });
    expect(auth.isAuthenticated()).toBe(true);
  });

  it('should use a single refresh for concurrent requests', () => {
    const first = vi.fn();
    const second = vi.fn();

    http.get(accountUrl).subscribe(first);
    http.get(accountUrl).subscribe(second);

    const requests = testing.match(accountUrl);

    expect(requests.length).toBe(2);

    requests.forEach((request) => unauthorized(request));

    const refresh = testing.expectOne(refreshUrl);

    refreshSuccess(refresh);

    const retries = testing.match(accountUrl);

    expect(retries.length).toBe(2);

    retries.forEach((request) => request.flush({ result: true }));

    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);

    testing.expectNone(refreshUrl);
  });

  it('should expire the session when refresh fails', () => {
    const callback = vi.fn();

    http.get(accountUrl).subscribe({ error: callback });

    unauthorized(testing.expectOne(accountUrl));

    unauthorized(testing.expectOne(refreshUrl), 'api.auth.refresh-invalid');

    expect(auth.status()).toBe(AuthStatus.Unauthenticated);
    expect(callback).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalled();

    testing.expectNone(refreshUrl);
  });

  it('should not refresh invalid login credentials', () => {
    const callback = vi.fn();

    http.post(loginUrl, {}).subscribe({ error: callback });

    unauthorized(testing.expectOne(loginUrl), 'api.auth.invalid-credentials');

    expect(callback).toHaveBeenCalledTimes(1);

    testing.expectNone(refreshUrl);
  });

  it('should not retry a request more than once', () => {
    const callback = vi.fn();

    http.get(accountUrl).subscribe({ error: callback });

    unauthorized(testing.expectOne(accountUrl));

    refreshSuccess(testing.expectOne(refreshUrl));

    unauthorized(testing.expectOne(accountUrl));

    expect(callback).toHaveBeenCalledTimes(1);

    testing.expectNone(refreshUrl);
    testing.expectNone(accountUrl);
  });
});
