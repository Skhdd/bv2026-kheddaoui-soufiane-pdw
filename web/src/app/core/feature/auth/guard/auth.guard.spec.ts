import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
} from '@angular/router';
import { firstValueFrom, isObservable, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthStatus } from '../data';
import { AuthService } from '../service';
import { authGuard } from './auth.guard';
import { guestGuard } from './guest.guard';

describe('Auth guards', () => {
  const status = signal(AuthStatus.Unknown);
  const restoreSession = vi.fn();

  const route = new ActivatedRouteSnapshot();
  const state = { url: '/' } as RouterStateSnapshot;

  beforeEach(() => {
    status.set(AuthStatus.Unknown);
    restoreSession.mockReset();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { status, restoreSession },
        },
      ],
    });
  });

  it('should allow an authenticated user', () => {
    status.set(AuthStatus.Authenticated);

    const result = TestBed.runInInjectionContext(() => authGuard(route, state));

    expect(result).toBe(true);
  });

  it('should redirect an unauthenticated user', () => {
    status.set(AuthStatus.Unauthenticated);

    const result = TestBed.runInInjectionContext(() => authGuard(route, state));

    const router = TestBed.inject(Router);

    expect(result).toEqual(
      router.createUrlTree(['/auth/login'], {
        queryParams: { returnUrl: '/' },
      }),
    );
  });

  it('should restore an unknown session', async () => {
    restoreSession.mockReturnValue(of(true));

    const result = TestBed.runInInjectionContext(() => authGuard(route, state));

    expect(isObservable(result) ? await firstValueFrom(result) : result).toBe(true);

    expect(restoreSession).toHaveBeenCalledTimes(1);
  });

  it('should reject a missing session', async () => {
    restoreSession.mockReturnValue(of(false));

    const result = TestBed.runInInjectionContext(() => authGuard(route, state));

    expect(isObservable(result) ? await firstValueFrom(result) : result).toEqual(
      TestBed.inject(Router).createUrlTree(['/auth/login'], {
        queryParams: { returnUrl: '/' },
      }),
    );
  });

  it('should allow guests to access login', () => {
    status.set(AuthStatus.Unauthenticated);

    const result = TestBed.runInInjectionContext(() => guestGuard(route, state));

    expect(result).toBe(true);
  });

  it('should redirect authenticated guests to home', () => {
    status.set(AuthStatus.Authenticated);

    const result = TestBed.runInInjectionContext(() => guestGuard(route, state));

    expect(result).toEqual(TestBed.inject(Router).createUrlTree(['/']));
  });
});
