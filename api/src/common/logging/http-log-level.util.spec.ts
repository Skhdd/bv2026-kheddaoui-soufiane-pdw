import { describe, expect, it } from '@jest/globals';

import { resolveHttpLogLevel } from './http-log-level.util';

describe('resolveHttpLogLevel', () => {
  it('silences successful health checks', () => {
    expect(resolveHttpLogLevel('/health/live', 200, false)).toBe('silent');
    expect(resolveHttpLogLevel('/health/ready', 200, false)).toBe('silent');
  });

  it('ignores query parameters for health checks', () => {
    expect(resolveHttpLogLevel('/health/live?probe=1', 200, false)).toBe(
      'silent',
    );
  });

  it('logs successful requests as info', () => {
    expect(resolveHttpLogLevel('/accounts', 200, false)).toBe('info');
  });

  it('logs client errors as warn', () => {
    expect(resolveHttpLogLevel('/auth/login', 401, false)).toBe('warn');
  });

  it('logs server errors as error', () => {
    expect(resolveHttpLogLevel('/accounts', 500, false)).toBe('error');
  });

  it('never silences failed health checks', () => {
    expect(resolveHttpLogLevel('/health/live', 503, false)).toBe('error');
  });

  it('prioritizes explicit errors', () => {
    expect(resolveHttpLogLevel('/accounts', 200, true)).toBe('error');
  });
});
