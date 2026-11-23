import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { PinoLogger } from 'nestjs-pino';

import { LogCategory } from '@common/logging/data/enum/log-category.enum';

import { ApiCodeResponse, ApiException, ApiResponse } from '../data';

@Catch()
@Injectable()
export class ApiExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger: PinoLogger) {
    this.logger.setContext(ApiExceptionFilter.name);
  }

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<Response>();
    const request = http.getRequest<Request>();

    const statusCode = this.getStatusCode(exception);
    const body = this.toApiResponse(exception);

    const requestId = (request as Request & { id?: string }).id;

    const context = {
      category: LogCategory.Error,
      requestId,
      code: body.code,
      statusCode,
      method: request.method,
      path: request.path,
      exceptionName:
        exception instanceof Error ? exception.name : 'UnknownException',
    };

    if (statusCode >= 500) {
      this.logger.error(
        {
          ...context,
          event: 'error.request.unhandled',
          err: exception instanceof Error ? exception : undefined,
        },
        'Unhandled HTTP exception',
      );
    } else {
      this.logger.warn(
        {
          ...context,
          event: 'error.request.handled',
          ...(exception instanceof ApiException && exception.logMessage
            ? { logMessage: exception.logMessage }
            : {}),
        },
        'Handled HTTP exception',
      );
    }

    response.status(statusCode).json(body);
  }

  private getStatusCode(exception: unknown): number {
    if (exception instanceof HttpException) {
      return exception.getStatus();
    }

    return HttpStatus.INTERNAL_SERVER_ERROR;
  }

  private toApiResponse(exception: unknown): ApiResponse<unknown> {
    if (exception instanceof ApiException) {
      const apiException = exception as ApiException<unknown>;

      return ApiResponse.error({
        code: apiException.apiCode,
        data: apiException.apiData,
        validationErrors: apiException.apiValidationErrors,
      });
    }

    return ApiResponse.error({
      code: ApiCodeResponse.CommonError,
    });
  }
}
