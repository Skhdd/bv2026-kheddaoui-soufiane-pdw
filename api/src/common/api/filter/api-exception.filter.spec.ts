import {
  HttpStatus,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { ArgumentsHost } from '@nestjs/common';
import { describe, expect, it } from '@jest/globals';
import type { Request, Response } from 'express';
import type { PinoLogger } from 'nestjs-pino';

import { ApiException, ApiResponse, ValidationException } from '../data';
import { ApiExceptionFilter } from './api-exception.filter';

type LogEntry = {
  level: 'warn' | 'error';
  fields: Record<string, unknown>;
};

const executeFilter = (exception: unknown) => {
  const logs: LogEntry[] = [];

  const logger = {
    setContext: () => undefined,
    warn: (fields: Record<string, unknown>) => {
      logs.push({ level: 'warn', fields });
    },
    error: (fields: Record<string, unknown>) => {
      logs.push({ level: 'error', fields });
    },
  } as unknown as PinoLogger;

  let statusCode: number | undefined;
  let body: unknown;

  const response: Response = {
    status: (code: number): Response => {
      statusCode = code;
      return response;
    },
    json: (data: unknown): Response => {
      body = data;
      return response;
    },
  } as unknown as Response;

  const request = {
    id: 'test-request-id',
    method: 'GET',
    path: '/test',
  } as unknown as Request;

  const host = {
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => response,
    }),
  } as unknown as ArgumentsHost;

  new ApiExceptionFilter(logger).catch(exception, host);

  return { statusCode, body, logs };
};

describe('ApiExceptionFilter', () => {
  it('returns a generic envelope for 404', () => {
    const result = executeFilter(new NotFoundException('Private details'));

    expect(result.statusCode).toBe(404);
    expect(result.body).toEqual(ApiResponse.error());
    expect(result.logs).toHaveLength(1);
    expect(result.logs[0].level).toBe('warn');
    expect(result.logs[0].fields.event).toBe('error.request.handled');
  });

  it('returns a generic envelope for 401', () => {
    const result = executeFilter(new UnauthorizedException('Secret message'));

    expect(result.statusCode).toBe(401);
    expect(result.body).toEqual(ApiResponse.error());
    expect(result.logs[0].level).toBe('warn');
  });

  it('preserves application error codes for 400', () => {
    const result = executeFilter(
      new ApiException({
        statusCode: HttpStatus.BAD_REQUEST,
        code: 'api.test.invalid',
        logMessage: 'Private technical detail',
      }),
    );

    expect(result.statusCode).toBe(400);
    expect(result.body).toEqual(
      ApiResponse.error({ code: 'api.test.invalid' }),
    );
    expect(JSON.stringify(result.body)).not.toContain(
      'Private technical detail',
    );
    expect(result.logs[0].fields.logMessage).toBe('Private technical detail');
  });

  it('preserves structured validation errors for 422', () => {
    const validationErrors = [
      {
        property: 'email',
        messages: ['api.common.validation.error.is-email'],
      },
    ];

    const result = executeFilter(new ValidationException(validationErrors));

    expect(result.statusCode).toBe(422);
    expect(result.body).toEqual(
      ApiResponse.error({
        code: 'api.common.validation-error',
        validationErrors,
      }),
    );
    expect(result.logs[0].level).toBe('warn');
  });

  it('hides unexpected errors and logs them as error', () => {
    const exception = new Error('Secret database password');

    const result = executeFilter(exception);

    expect(result.statusCode).toBe(500);
    expect(result.body).toEqual(ApiResponse.error());
    expect(JSON.stringify(result.body)).not.toContain(
      'Secret database password',
    );

    expect(result.logs[0].level).toBe('error');
    expect(result.logs[0].fields.event).toBe('error.request.unhandled');
    expect(result.logs[0].fields.err).toBe(exception);
    expect(result.logs[0].fields.requestId).toBe('test-request-id');
  });
});
