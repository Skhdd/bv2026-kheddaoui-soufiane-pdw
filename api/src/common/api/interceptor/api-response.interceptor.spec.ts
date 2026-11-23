import type { CallHandler, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it } from '@jest/globals';
import { firstValueFrom, of } from 'rxjs';

import { ApiCodeResponse, ApiResponse } from '../data';
import { ApiSuccessCode, SkipApiTransform } from '../decorator';
import { ApiResponseInterceptor } from './api-response.interceptor';

class BasicController {
  normal(this: void): string {
    return 'ok';
  }
}

@ApiSuccessCode(ApiCodeResponse.AuthLoginSuccess)
class ExampleController {
  normal(this: void): string {
    return 'ok';
  }

  @ApiSuccessCode(ApiCodeResponse.AccountMeSuccess)
  custom(this: void): string {
    return 'custom';
  }

  @SkipApiTransform()
  raw(this: void): string {
    return 'raw';
  }
}

@SkipApiTransform()
class RawController {
  normal(this: void): string {
    return 'raw';
  }
}

const contextFor = (
  controller: new () => object,
  handler: (this: void) => string,
): ExecutionContext =>
  ({
    getClass: () => controller,
    getHandler: () => handler,
  }) as unknown as ExecutionContext;

describe('ApiResponseInterceptor', () => {
  const interceptor = new ApiResponseInterceptor(new Reflector());

  const execute = async (
    context: ExecutionContext,
    data: unknown,
  ): Promise<unknown> => {
    const next: CallHandler = { handle: () => of(data) };
    return firstValueFrom(interceptor.intercept(context, next));
  };

  it('wraps responses with the default success code', async () => {
    const result = await execute(
      contextFor(BasicController, BasicController.prototype.normal),
      { id: '123' },
    );

    expect(result).toEqual(
      ApiResponse.success({ id: '123' }, ApiCodeResponse.CommonSuccess),
    );
  });

  it('uses the controller success code', async () => {
    const result = await execute(
      contextFor(ExampleController, ExampleController.prototype.normal),
      { ok: true },
    );

    expect(result).toEqual(
      ApiResponse.success({ ok: true }, ApiCodeResponse.AuthLoginSuccess),
    );
  });

  it('prioritizes method metadata over controller metadata', async () => {
    const result = await execute(
      contextFor(ExampleController, ExampleController.prototype.custom),
      { id: '123' },
    );

    expect(result).toEqual(
      ApiResponse.success({ id: '123' }, ApiCodeResponse.AccountMeSuccess),
    );
  });

  it('skips transformation when requested on a method', async () => {
    const data = { status: 'ok' };

    const result = await execute(
      contextFor(ExampleController, ExampleController.prototype.raw),
      data,
    );

    expect(result).toEqual(data);
  });

  it('skips transformation when requested on a controller', async () => {
    const data = { status: 'ok' };

    const result = await execute(
      contextFor(RawController, RawController.prototype.normal),
      data,
    );

    expect(result).toEqual(data);
  });
});
