import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CsrfTokenService } from '../service/csrf-token.service';
import { buildApiUrl } from '../utils/api-url.util';
import { apiCredentialsInterceptor } from './api-credentials.interceptor';
import { csrfInterceptor } from './csrf.interceptor';

describe('Interceptors', () => {
  let http: HttpClient;
  let testing: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiCredentialsInterceptor, csrfInterceptor])),
        provideHttpClientTesting(),
        {
          provide: CsrfTokenService,
          useValue: { read: () => 'token' },
        },
      ],
    });

    http = TestBed.inject(HttpClient);
    testing = TestBed.inject(HttpTestingController);
  });

  afterEach(() => testing.verify());

  it('adds CSRF to API writes', () => {
    const url = buildApiUrl('/api/auth/logout');

    http.post(url, null).subscribe();

    const req = testing.expectOne(url);

    expect(req.request.headers.get('X-CSRF-Token')).toBe('token');
    expect(req.request.withCredentials).toBe(true);

    req.flush({});
  });

  it('does not attach CSRF to safe requests', () => {
    const url = buildApiUrl('/api/account/me');

    http.get(url).subscribe();

    const req = testing.expectOne(url);

    expect(req.request.headers.has('X-CSRF-Token')).toBe(false);
    expect(req.request.withCredentials).toBe(true);

    req.flush({});
  });

  it('does not attach credentials to external requests', () => {
    const url = 'https://example.invalid/test';

    http.post(url, null).subscribe();

    const req = testing.expectOne(url);

    expect(req.request.headers.has('X-CSRF-Token')).toBe(false);
    expect(req.request.withCredentials).toBe(false);

    req.flush({});
  });
});
