import { z } from 'zod';

import { AppMode, DatabaseType, LogLevel } from '../data/enum';

const booleanFromStringSchema = z
  .enum(['true', 'false'])
  .transform((value) => value === 'true');

const nonEmptyStringSchema = z.string().trim().min(1);

const appModeSchema = z
  .enum(['DEV', 'TEST', 'PROD', 'development', 'test', 'production'])
  .transform((value) => {
    if (value === 'development') return AppMode.Dev;
    if (value === 'test') return AppMode.Test;
    if (value === 'production') return AppMode.Prod;
    return value as AppMode;
  });

const corsOriginsSchema = nonEmptyStringSchema.transform((value, context) => {
  const origins = value.split(',').map((origin) => origin.trim());

  if (origins.some((origin) => !origin || origin.includes('*'))) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'APP_CORS_ORIGIN must be an explicit allowlist',
    });

    return z.NEVER;
  }

  return origins;
});

const environmentSchema = z
  .object({
    NODE_ENV: appModeSchema,

    APP_NAME: nonEmptyStringSchema.default('api'),
    APP_PORT: z.coerce.number().int().min(1).max(65535).default(3000),

    APP_BASE_URL: nonEmptyStringSchema
      .regex(/^[a-zA-Z0-9][a-zA-Z0-9/_-]*$/)
      .default('api'),

    APP_CORS_ORIGIN: corsOriginsSchema.prefault('http://localhost:4200'),
    APP_TRUST_PROXY: booleanFromStringSchema.prefault('false'),

    APP_HTTP_PAYLOAD_ERROR_CODE: z.coerce
      .number()
      .int()
      .min(400)
      .max(499)
      .default(422),

    LOG_LEVEL: z.nativeEnum(LogLevel).default(LogLevel.Debug),

    SWAGGER_ENABLED: booleanFromStringSchema.prefault('true'),
    SWAGGER_TITLE: nonEmptyStringSchema.default('API'),
    SWAGGER_DESCRIPTION: nonEmptyStringSchema.default('HTTP API'),
    SWAGGER_VERSION: nonEmptyStringSchema.default('0.1.0'),

    SWAGGER_PATH: nonEmptyStringSchema
      .regex(/^[a-zA-Z0-9][a-zA-Z0-9/_-]*$/)
      .default('docs'),

    DB_TYPE: z.nativeEnum(DatabaseType).default(DatabaseType.Postgres),
    DB_HOST: nonEmptyStringSchema.default('localhost'),
    DB_PORT: z.coerce.number().int().min(1).max(65535).default(5432),
    DB_USER: nonEmptyStringSchema.default('postgres'),
    DB_PASSWORD: nonEmptyStringSchema,
    DB_DATABASE: nonEmptyStringSchema.default('hoos'),

    DB_SYNC: booleanFromStringSchema.prefault('false'),
    DB_MIGRATION: booleanFromStringSchema.prefault('false'),
    DB_LOG: booleanFromStringSchema.prefault('false'),

    DB_SCHEMA: z
      .string()
      .regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/)
      .default('public'),

    AUTH_PASSWORD_MIN_LENGTH: z.coerce.number().int().min(1).default(15),

    AUTH_PASSWORD_MAX_LENGTH: z.coerce
      .number()
      .int()
      .min(64)
      .max(1024)
      .default(128),

    AUTH_PASSWORD_ARGON2_MEMORY_COST: z.coerce
      .number()
      .int()
      .min(19456)
      .default(65536),

    AUTH_PASSWORD_ARGON2_TIME_COST: z.coerce.number().int().min(2).default(3),

    AUTH_PASSWORD_ARGON2_PARALLELISM: z.coerce.number().int().min(1).default(1),

    AUTH_PASSWORD_MAX_ATTEMPTS: z.coerce
      .number()
      .int()
      .min(1)
      .max(100)
      .default(5),

    AUTH_PASSWORD_LOCKOUT_SECONDS: z.coerce.number().int().min(1).default(900),

    AUTH_ACCESS_TOKEN_TTL_SECONDS: z.coerce
      .number()
      .int()
      .min(1)
      .max(600)
      .default(600),

    AUTH_REFRESH_TOKEN_TTL_SECONDS: z.coerce
      .number()
      .int()
      .min(1)
      .default(604800),

    AUTH_SESSION_ABSOLUTE_TTL_SECONDS: z.coerce
      .number()
      .int()
      .min(1)
      .default(2592000),

    AUTH_REFRESH_TOKEN_PEPPER: z.string().default(''),

    AUTH_JWT_ACTIVE_KID: nonEmptyStringSchema.default('dev-active'),

    AUTH_JWT_PRIVATE_KEY_BASE64: z.string().default(''),

    AUTH_JWT_PUBLIC_KEYS_JSON: z.string().default('{}'),

    AUTH_TEST_REFRESH_FAILURE_POINT: z
      .enum([
        '',
        'after-successor-persistence',
        'after-consumed',
        'during-session-revocation',
        'during-family-revocation',
      ])
      .default(''),

    // Variables conservees pour les services HOOS existants
    JWT_ISSUER: nonEmptyStringSchema,
    JWT_AUDIENCE: nonEmptyStringSchema,
    JWT_PRIVATE_KEY_PATH: nonEmptyStringSchema,
    JWT_PUBLIC_KEY_PATH: nonEmptyStringSchema,
    OPAQUE_TOKEN_HMAC_KEY_PATH: nonEmptyStringSchema,
  })
  .superRefine((environment, context) => {
    if (environment.NODE_ENV === AppMode.Prod && environment.DB_SYNC) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['DB_SYNC'],
        message: 'DB_SYNC=true is not allowed in production',
      });
    }

    if (
      environment.AUTH_PASSWORD_MIN_LENGTH >
      environment.AUTH_PASSWORD_MAX_LENGTH
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['AUTH_PASSWORD_MIN_LENGTH'],
        message: 'Minimum password length exceeds maximum',
      });
    }

    if (
      environment.AUTH_REFRESH_TOKEN_TTL_SECONDS >
      environment.AUTH_SESSION_ABSOLUTE_TTL_SECONDS
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['AUTH_REFRESH_TOKEN_TTL_SECONDS'],
        message: 'Refresh token TTL cannot exceed session TTL',
      });
    }

    if (environment.NODE_ENV === AppMode.Prod) {
      if (!environment.AUTH_REFRESH_TOKEN_PEPPER) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['AUTH_REFRESH_TOKEN_PEPPER'],
          message: 'Production refresh token pepper is required',
        });
      }

      if (environment.AUTH_TEST_REFRESH_FAILURE_POINT) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['AUTH_TEST_REFRESH_FAILURE_POINT'],
          message: 'Test failure injection is forbidden in production',
        });
      }

      if (
        !environment.AUTH_JWT_PRIVATE_KEY_BASE64 ||
        environment.AUTH_JWT_PUBLIC_KEYS_JSON === '{}'
      ) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['AUTH_JWT_PRIVATE_KEY_BASE64'],
          message: 'Production JWT key material is required',
        });
      }
    }
  });

export type ValidatedEnvironment = z.infer<typeof environmentSchema>;

export const validateEnvironment = (
  config: Record<string, unknown>,
): ValidatedEnvironment => {
  const result = environmentSchema.safeParse(config);

  if (!result.success) {
    const message = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');

    throw new Error(`Invalid environment configuration: ${message}`);
  }

  return result.data;
};
