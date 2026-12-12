import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '@auth/service';
import { NotificationService } from '@core/component';
import { SessionPage } from './session-page';

describe('SessionPage', () => {
  const logout = vi.fn();
  const notifyError = vi.fn();

  beforeEach(() => {
    logout.mockReset();
    notifyError.mockReset();

    TestBed.configureTestingModule({
      imports: [SessionPage],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            logout,
            isAuthenticated: signal(true),
            session: signal({
              accountId: 'test-account',
              email: 'test@example.com',
            }),
          },
        },
        {
          provide: NotificationService,
          useValue: {
            error: notifyError,
          },
        },
      ],
    });
  });

  it('redirects to login after logout', () => {
    logout.mockReturnValue(of(null));

    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    const fixture = TestBed.createComponent(SessionPage);

    fixture.componentInstance.logout();

    expect(logout).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('/auth/login');
  });

  it('notifies the user when server logout fails', () => {
    logout.mockReturnValue(throwError(() => new Error('Server error')));

    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    const fixture = TestBed.createComponent(SessionPage);

    fixture.componentInstance.logout();

    expect(notifyError).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('/auth/login');
  });
});
