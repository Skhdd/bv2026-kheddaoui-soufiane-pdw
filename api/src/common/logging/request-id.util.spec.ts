import { describe, expect, it } from '@jest/globals';

import { createUlid, ULID_REGEX } from '@common/database';

import {
  REQUEST_ID_HEADER,
  REQUEST_ID_RESPONSE_HEADER,
  resolveRequestId,
} from './request-id.util';

describe('resolveRequestId', () => {
  it('generates an ULID when no header is provided', () => {
    expect(resolveRequestId(undefined)).toMatch(ULID_REGEX);
  });

  it('keeps a valid incoming ULID', () => {
    const id = createUlid();
    expect(resolveRequestId(id)).toBe(id);
  });

  it('replaces an invalid identifier', () => {
    const result = resolveRequestId('invalid-id');
    expect(result).toMatch(ULID_REGEX);
  });

  it('uses the first value of an array', () => {
    const id = createUlid();
    expect(resolveRequestId([id, 'invalid-id'])).toBe(id);
  });

  it('rejects an invalid first array value', () => {
    const result = resolveRequestId(['invalid-id', createUlid()]);
    expect(result).toMatch(ULID_REGEX);
  });

  it('defines the correct HTTP headers', () => {
    expect(REQUEST_ID_HEADER).toBe('x-request-id');
    expect(REQUEST_ID_RESPONSE_HEADER).toBe('X-Request-Id');
  });
});
