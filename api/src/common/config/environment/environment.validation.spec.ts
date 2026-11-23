import { describe, expect, it } from '@jest/globals';

import { AppMode } from '../data/enum';
import { validateEnvironment } from './environment.validation';

const validConfig = {
  NODE_ENV: 'DEV',
  DB_PASSWORD: 'test-password',
  OPAQUE_TOKEN_HMAC_KEY_PATH: './test-hmac.key',
  JWT_ISSUER: 'test-api',
  JWT_AUDIENCE: 'test-client',
  JWT_PRIVATE_KEY_PATH: './test-private.pem',
  JWT_PUBLIC_KEY_PATH: './test-public.pem',
};

describe('Environment validation', () => {
  it('accepts a valid configuration', () => {
    const result = validateEnvironment(validConfig);

    expect(result.NODE_ENV).toBe(AppMode.Dev);
    expect(result.APP_PORT).toBe(3000);
    expect(result.DB_SYNC).toBe(false);
  });

  it('converts boolean strings correctly', () => {
    const result = validateEnvironment({
      ...validConfig,
      DB_SYNC: 'true',
    });

    expect(result.DB_SYNC).toBe(true);
  });

  it('rejects invalid boolean values', () => {
    expect(() =>
      validateEnvironment({
        ...validConfig,
        DB_SYNC: 'yes',
      }),
    ).toThrow(/DB_SYNC/);
  });

  it('rejects DB_SYNC in production', () => {
    expect(() =>
      validateEnvironment({
        ...validConfig,
        NODE_ENV: 'PROD',
        DB_SYNC: 'true',
      }),
    ).toThrow(/DB_SYNC=true is not allowed in production/);
  });

  it('rejects wildcard CORS', () => {
    expect(() =>
      validateEnvironment({
        ...validConfig,
        APP_CORS_ORIGIN: '*',
      }),
    ).toThrow(/APP_CORS_ORIGIN/);
  });

  it('rejects an invalid port', () => {
    expect(() =>
      validateEnvironment({
        ...validConfig,
        APP_PORT: '70000',
      }),
    ).toThrow(/APP_PORT/);
  });

  it('rejects a missing database password', () => {
    const { DB_PASSWORD: _password, ...config } = validConfig;
    void _password;

    expect(() => validateEnvironment(config)).toThrow(/DB_PASSWORD/);
  });
});
