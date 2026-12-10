import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiService } from './api.service';
import { buildApiUrl } from '../utils/api-url.util';

describe('ApiService', () => {
  let api: ApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    api = TestBed.inject(ApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('should retrieve the health status', () => {
    const callback = vi.fn();

    api.getRaw('/health/live').subscribe(callback);

    const request = http.expectOne(buildApiUrl('/health/live'));

    expect(request.request.method).toBe('GET');

    request.flush({ status: 'ok' });

    expect(callback).toHaveBeenCalledWith({ status: 'ok' });
  });

  it('should send a registration payload', () => {
    const payload = {
      email: 'test@example.com',
      password: 'test-password-123',
    };

    const callback = vi.fn();

    api.post('/api/auth/register', payload).subscribe(callback);

    const request = http.expectOne(buildApiUrl('/api/auth/register'));

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(payload);

    const response = {
      code: 'api.auth.register.success',
      result: true,
      data: { accountId: 'test-id' },
      validationErrors: [],
    };

    request.flush(response);

    expect(callback).toHaveBeenCalledWith(response);
  });

  it('should normalize HTTP errors', () => {
    const callback = vi.fn();

    api.get('/api/account/me').subscribe({
      error: callback,
    });

    const request = http.expectOne(buildApiUrl('/api/account/me'));

    request.flush(
      {
        code: 'api.auth.unauthorized',
        result: false,
        data: null,
        validationErrors: [],
      },
      { status: 401, statusText: 'Unauthorized' },
    );

    expect(callback).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 401,
        code: 'api.auth.unauthorized',
      }),
    );
  });
});
