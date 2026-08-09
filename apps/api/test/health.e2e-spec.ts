import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { loadEnvironment } from '../src/env';
import { configureApp } from '../src/main';

describe('Health (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;

  beforeAll(async () => {
    loadEnvironment();
    process.env.DATABASE_URL ??=
      'postgresql://postgres:postgres@localhost:5432/vendorapp';
    process.env.DIRECT_URL ??=
      'postgresql://postgres:postgres@localhost:5432/vendorapp';
    process.env.CSRF_COOKIE_NAME ??= 'vendrman_csrf';
    process.env.CSRF_COOKIE_SECURE ??= 'false';
    process.env.CSRF_COOKIE_SAME_SITE ??= 'lax';
    process.env.RESEND_API_KEY = '';
    process.env.EMAIL_FROM = '';
    process.env.TRUST_PROXY = 'true';
    prisma = new PrismaClient();
    await prisma.$connect();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  it('reports liveness without touching the database', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/health/live')
      .expect(200);

    expect(response.body.ok).toBe(true);
    expect(response.body.service).toBe('vendorapp-api');
    expect(response.body.database).toBeUndefined();
  });

  it('reports readiness including a live database check', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/health')
      .expect(200);

    expect(response.body.ok).toBe(true);
    expect(response.body.database).toBe('connected');
  });
});
