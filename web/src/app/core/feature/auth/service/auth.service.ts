import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_ENDPOINTS, ApiResponse, ApiService } from '@core/api';
import { LoginPayload, LoginResponseDto, RegisterPayload, RegistrationResponseDto } from '../data';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);

  register(payload: RegisterPayload): Observable<ApiResponse<RegistrationResponseDto>> {
    return this.api.post<RegistrationResponseDto>(API_ENDPOINTS.auth.register, payload);
  }

  login(payload: LoginPayload): Observable<ApiResponse<LoginResponseDto>> {
    return this.api.post<LoginResponseDto>(API_ENDPOINTS.auth.login, payload);
  }
}
