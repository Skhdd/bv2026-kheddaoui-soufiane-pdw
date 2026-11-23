import { describe, expect, it } from '@jest/globals';

import { LOG_REDACTION_PATHS } from './logging-redaction';

describe('Logging redaction paths', () => {
  it('protects authorization headers', () => {
    expect(LOG_REDACTION_PATHS).toContain('req.headers.authorization');
  });

  it('protects request cookies', () => {
    expect(LOG_REDACTION_PATHS).toContain('req.headers.cookie');
  });

  it('protects response cookies', () => {
    expect(LOG_REDACTION_PATHS).toContain('res.headers["set-cookie"]');
  });

  it('protects passwords in request bodies', () => {
    expect(LOG_REDACTION_PATHS).toContain('req.body.password');
    expect(LOG_REDACTION_PATHS).toContain('req.body.*.password');
  });

  it('protects authentication tokens', () => {
    expect(LOG_REDACTION_PATHS).toContain('req.body.accessToken');
    expect(LOG_REDACTION_PATHS).toContain('req.body.refreshToken');
    expect(LOG_REDACTION_PATHS).toContain('req.query.token');
  });

  it('does not redact ordinary fields', () => {
    expect(LOG_REDACTION_PATHS).not.toContain('req.body.email');
  });
});
