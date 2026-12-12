import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { finalize, take } from 'rxjs';
import { AuthService } from '@auth/service';
import { Button } from '@core/component';
import { AppRoutes } from '@core/data';

@Component({
  selector: 'app-session-page',
  imports: [Button, RouterLink],
  templateUrl: './session-page.html',
  styleUrl: './session-page.scss',
})
export class SessionPage {
  protected readonly auth = inject(AuthService);
  protected readonly AppRoutes = AppRoutes;

  private readonly router = inject(Router);

  protected readonly loading = signal(false);
  protected readonly message = signal<string | null>(null);

  logout(): void {
    if (this.loading()) return;

    this.message.set(null);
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
          this.message.set('La déconnexion serveur a échoué.');
        },
      });
  }
}
