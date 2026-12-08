import { describe, beforeAll, afterAll, it, expect } from '@jest/globals';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { config } from 'dotenv';
import { randomUUID } from 'node:crypto';
import request from 'supertest';

import { AppModule } from '@root/app.module';
import { configureApplication } from '@root/bootstrap/application-bootstrap';

describe('HOOS API (e2e)', () => {
  let app: NestExpressApplication;

  const origin = 'http://localhost:4200';
  const password = 'HOOS-Test!LongSecurePassword2026';

  const newEmail = (): string => `pdw-${randomUUID()}@example.test`;

  beforeAll(async () => {
    config({ quiet: true });

    if (
      process.env.DB_DATABASE !== 'hoos_pdw_test_20261208' ||
      !['localhost', '127.0.0.1', '::1'].includes(
        process.env.DB_HOST ?? 'localhost',
      ) ||
      process.env.DB_SYNC !== 'false' ||
      process.env.DB_MIGRATION !== 'false'
    ) {
      throw new Error('Base de test autorisee obligatoire');
    }

    process.env.NODE_ENV = 'TEST';
    process.env.LOG_LEVEL = 'error';

    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule.register()],
    }).compile();

    app = moduleFixture.createNestApplication<NestExpressApplication>({
      bodyParser: false,
    });

    configureApplication(app);
    await app.init();
  }, 30000);

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('GET /health/live retourne 200', async () => {
    await request(app.getHttpServer()).get('/health/live').expect(200);
  });

  it('GET /health/ready retourne 200', async () => {
    await request(app.getHttpServer()).get('/health/ready').expect(200);
  });

  it('Refuse un compte sans authentification', async () => {
    await request(app.getHttpServer()).get('/api/account/me').expect(401);
  });

  it('Inscrit un compte et refuse une adresse deja utilisee', async () => {
    const email = newEmail();

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .set('Origin', origin)
      .send({ email, password })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .set('Origin', origin)
      .send({ email, password })
      .expect(409);
  });

  it('Refuse un mot de passe trop court', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .set('Origin', origin)
      .send({
        email: newEmail(),
        password: 'abc',
      })
      .expect(400);
  });

  it('Refuse un champ non autorise', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .set('Origin', origin)
      .send({
        email: newEmail(),
        password,
        admin: true,
      })
      .expect(422);
  });

  it('Refuse une origine non autorisee', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .set('Origin', 'https://unauthorized.example')
      .send({
        email: newEmail(),
        password,
      })
      .expect(403);
  });

  it('Authentifie puis revoque une session', async () => {
    const email = newEmail();
    const server = app.getHttpServer();

    await request(server)
      .post('/api/auth/register')
      .set('Origin', origin)
      .send({ email, password })
      .expect(201);

    const login = await request(server)
      .post('/api/auth/login')
      .set('Origin', origin)
      .send({ email, password })
      .expect(200);

    const rawHeaders: unknown = login.headers['set-cookie'];
    const values: unknown[] = Array.isArray(rawHeaders)
      ? rawHeaders
      : [rawHeaders];

    const headers = values.filter(
      (header): header is string => typeof header === 'string',
    );

    expect(headers.length).toBeGreaterThan(0);

    const cookies = headers.map((header) => header.split(';')[0]);

    expect(cookies.some((cookie) => cookie.startsWith('hoos-access='))).toBe(
      true,
    );

    expect(cookies.some((cookie) => cookie.startsWith('hoos-refresh='))).toBe(
      true,
    );

    const csrf = cookies
      .find((cookie) => cookie.startsWith('hoos-csrf='))
      ?.slice('hoos-csrf='.length);

    expect(csrf).toBeTruthy();

    const cookieHeader = cookies.join('; ');

    await request(server)
      .get('/api/account/me')
      .set('Cookie', cookieHeader)
      .expect(200);

    await request(server)
      .post('/api/auth/logout')
      .set('Origin', origin)
      .set('Cookie', cookieHeader)
      .expect(403);

    await request(server)
      .post('/api/auth/logout')
      .set('Origin', origin)
      .set('Cookie', cookieHeader)
      .set('X-CSRF-Token', csrf ?? '')
      .expect(200);

    await request(server)
      .get('/api/account/me')
      .set('Cookie', cookieHeader)
      .expect(401);
  });

  function readCookies(
    raw: unknown,
    previous = new Map<string, string>(),
  ): Map<string, string> {
    const result = new Map(previous);
    const values: unknown[] = Array.isArray(raw) ? raw : [raw];

    for (const value of values) {
      if (typeof value !== 'string') continue;

      const pair = value.split(';')[0];
      const index = pair.indexOf('=');

      if (index > 0) {
        result.set(pair.slice(0, index), pair.slice(index + 1));
      }
    }

    return result;
  }

  function cookieHeader(cookies: Map<string, string>): string {
    return [...cookies.entries()]
      .map(([name, value]) => `${name}=${value}`)
      .join('; ');
  }

  it('Rejeu du refresh token et revocation de la session', async () => {
    const email = newEmail();
    const server = app.getHttpServer();

    await request(server)
      .post('/api/auth/register')
      .set('Origin', origin)
      .send({ email, password })
      .expect(201);

    const login = await request(server)
      .post('/api/auth/login')
      .set('Origin', origin)
      .send({ email, password })
      .expect(200);

    const original = readCookies(login.headers['set-cookie']);

    const refresh = await request(server)
      .post('/api/auth/refresh')
      .set('Origin', origin)
      .set('Cookie', cookieHeader(original))
      .set('X-CSRF-Token', original.get('hoos-csrf') ?? '')
      .expect(200);

    const rotated = readCookies(refresh.headers['set-cookie'], original);

    expect(rotated.get('hoos-refresh')).toBeTruthy();
    expect(rotated.get('hoos-refresh')).not.toBe(original.get('hoos-refresh'));

    await request(server)
      .get('/api/account/me')
      .set('Cookie', cookieHeader(original))
      .expect(401);

    await request(server)
      .get('/api/account/me')
      .set('Cookie', cookieHeader(rotated))
      .expect(200);

    await request(server)
      .post('/api/auth/refresh')
      .set('Origin', origin)
      .set('Cookie', cookieHeader(original))
      .set('X-CSRF-Token', original.get('hoos-csrf') ?? '')
      .expect(401);

    await request(server)
      .get('/api/account/me')
      .set('Cookie', cookieHeader(rotated))
      .expect(401);

    await request(server)
      .post('/api/auth/refresh')
      .set('Origin', origin)
      .set('Cookie', cookieHeader(rotated))
      .set('X-CSRF-Token', rotated.get('hoos-csrf') ?? '')
      .expect(401);
  });

  it('Logout-all revoque toutes les sessions du compte', async () => {
    const email = newEmail();
    const server = app.getHttpServer();

    await request(server)
      .post('/api/auth/register')
      .set('Origin', origin)
      .send({ email, password })
      .expect(201);

    const first = await request(server)
      .post('/api/auth/login')
      .set('Origin', origin)
      .send({ email, password })
      .expect(200);

    const second = await request(server)
      .post('/api/auth/login')
      .set('Origin', origin)
      .send({ email, password })
      .expect(200);

    const firstCookies = readCookies(first.headers['set-cookie']);
    const secondCookies = readCookies(second.headers['set-cookie']);

    await request(server)
      .get('/api/account/me')
      .set('Cookie', cookieHeader(firstCookies))
      .expect(200);

    await request(server)
      .get('/api/account/me')
      .set('Cookie', cookieHeader(secondCookies))
      .expect(200);

    await request(server)
      .post('/api/auth/logout-all')
      .set('Origin', origin)
      .set('Cookie', cookieHeader(firstCookies))
      .set('X-CSRF-Token', firstCookies.get('hoos-csrf') ?? '')
      .expect(200);

    for (const cookies of [firstCookies, secondCookies]) {
      await request(server)
        .get('/api/account/me')
        .set('Cookie', cookieHeader(cookies))
        .expect(401);

      await request(server)
        .post('/api/auth/refresh')
        .set('Origin', origin)
        .set('Cookie', cookieHeader(cookies))
        .set('X-CSRF-Token', cookies.get('hoos-csrf') ?? '')
        .expect(401);
    }
  });
});
