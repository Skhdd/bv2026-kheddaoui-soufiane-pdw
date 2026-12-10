import { inject, Injectable } from '@angular/core';
import { API_ENDPOINTS, ApiService } from '@core/api';

export interface HealthResponse {
  status: string;
}

@Injectable({ providedIn: 'root' })
export class HealthService {
  private readonly api = inject(ApiService);

  live() {
    return this.api.getRaw<HealthResponse>(API_ENDPOINTS.health.live);
  }

  ready() {
    return this.api.getRaw<HealthResponse>(API_ENDPOINTS.health.ready);
  }
}
