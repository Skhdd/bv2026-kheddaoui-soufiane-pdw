import { Component, inject, signal } from '@angular/core';
import { HealthService } from '@core/service/health.service';

@Component({
  selector: 'app-session-page',
  templateUrl: './session-page.html',
  styleUrl: './session-page.scss',
})
export class SessionPage {
  private readonly health = inject(HealthService);

  protected readonly status = signal('Non vérifié');

  checkApi(): void {
    this.health.ready().subscribe({
      next: (response) => this.status.set(response.status),
      error: () => this.status.set('API indisponible'),
    });
  }
}
