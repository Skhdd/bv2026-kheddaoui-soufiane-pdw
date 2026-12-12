import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { finalize, take } from 'rxjs';
import { AuthService } from '@auth/service';
import { Button, NotificationService } from '@core/component';
import { AppRoutes } from '@core/data';

@Component({
  selector: 'app-session-page',
  imports: [Button, RouterLink],
  templateUrl: './session-page.html',
  styleUrl: './session-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SessionPage {
  protected readonly auth = inject(AuthService);
  protected readonly AppRoutes = AppRoutes;

  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);

  protected readonly loading = signal(false);

  logout(): void {
    if (this.loading()) return;

    this.loading.set(true);

    this.auth
      .logout()
      .pipe(
        take(1),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: () => {
          void this.router.navigateByUrl(AppRoutes.AUTH_LOGIN);
        },
        error: () => {
          this.notifications.error(
            'La déconnexion serveur a échoué. Votre session locale a été fermée.',
          );

          void this.router.navigateByUrl(AppRoutes.AUTH_LOGIN);
        },
      });
  }
}
