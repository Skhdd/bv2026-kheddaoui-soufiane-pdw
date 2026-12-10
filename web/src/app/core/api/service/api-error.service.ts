import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ApiError, ApiResponse } from '../data/model';

@Injectable({ providedIn: 'root' })
export class ApiErrorService {
  normalize(error: unknown): ApiError {
    if (error instanceof ApiError) {
      return error;
    }

    if (error instanceof HttpErrorResponse) {
      const body = error.error as Partial<ApiResponse<unknown>> | null;

      return new ApiError(
        error.status,
        typeof body?.code === 'string' ? body.code : 'api.common.error',
        Array.isArray(body?.validationErrors) ? body.validationErrors : [],
      );
    }

    return new ApiError(0, 'api.common.error');
  }
}
