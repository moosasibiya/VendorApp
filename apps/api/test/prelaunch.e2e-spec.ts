import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { loadEnvironment } from '../src/env';
import { configureApp } from '../src/main';

// Every request below sets a distinct X-Forwarded-For so each test gets its
// own `prelaunch-lead:<ip>` rate-limit bucket (5 requests/60s, shared by both
// /leads and /insiders) instead of all tests competing for one shared budget.
// TRUST_PROXY is enabled below so Express honors the header in this suite.
let nextTestIp = 1;
function freshIp(): string {
  nextTestIp += 1;
  return `10.10.0.${nextTestIp}`;
}

describe('Prelaunch (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;

  beforeAll(async () => {
    loadEnvironment();
    process.env.DATABASE_URL ??=
      'postgresql://postgres:postgres@localhost:5432/vendorapp';
    process.env.DIRECT_URL ??=
      'postgresql://postgres:postgres@localhost:5432/vendorapp';
    process.env.AUTH_TOKEN_SECRET ??=
      '4f3c56d5379ef4b3800a4c7187ce1c6b6f84e7fb93c8a0d353cc35f198530815';
    process.env.AUTH_EXPOSE_RESET_TOKEN ??= 'true';
    process.env.AUTH_COOKIE_SECURE ??= 'false';
    process.env.AUTH_COOKIE_SAME_SITE ??= 'lax';
    process.env.CSRF_COOKIE_NAME ??= 'vendrman_csrf';
    process.env.AUTH_MFA_ISSUER ??= 'Vendr Studios';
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

  beforeEach(async () => {
    await prisma.prelaunchLead.deleteMany();
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  function uniqueEmail(prefix: string): string {
    return `${prefix}.${Date.now()}.${Math.random().toString(36).slice(2)}@example.com`;
  }

  it('creates a prelaunch lead', async () => {
    const email = uniqueEmail('lead');
    const ip = freshIp();

    const response = await request(app.getHttpServer())
      .post('/api/prelaunch/leads')
      .set('X-Forwarded-For', ip)
      .send({ email, name: 'Lead Person', interestType: 'CLIENT' })
      .expect(201);

    expect(response.body.data.email).toBe(email);
    expect(typeof response.body.data.id).toBe('string');
    expect(response.body.message).toEqual(expect.any(String));
  });

  it('upserts a duplicate lead email instead of erroring', async () => {
    const email = uniqueEmail('dup-lead');
    const ip = freshIp();

    const first = await request(app.getHttpServer())
      .post('/api/prelaunch/leads')
      .set('X-Forwarded-For', ip)
      .send({ email })
      .expect(201);

    const second = await request(app.getHttpServer())
      .post('/api/prelaunch/leads')
      .set('X-Forwarded-For', ip)
      .send({ email })
      .expect(201);

    expect(second.body.data.id).toBe(first.body.data.id);
  });

  it('creates an insider signup and returns a referral code and invite link', async () => {
    const email = uniqueEmail('insider');
    const ip = freshIp();

    const response = await request(app.getHttpServer())
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', ip)
      .send({
        firstName: 'Insider',
        lastName: 'Person',
        email,
        phoneNumber: '0821234567',
        userType: 'CLIENT',
      })
      .expect(201);

    expect(response.body.data.duplicate).toBe(false);
    expect(response.body.data.foundingPosition).toBeGreaterThanOrEqual(1);
    expect(typeof response.body.data.referralCode).toBe('string');
    expect(response.body.data.inviteLink).toContain(
      response.body.data.referralCode,
    );
  });

  it('rejects an invalid phone number', async () => {
    await request(app.getHttpServer())
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', freshIp())
      .send({
        firstName: 'Bad',
        lastName: 'Phone',
        email: uniqueEmail('badphone'),
        phoneNumber: 'abcdefg',
        userType: 'CLIENT',
      })
      .expect(400);
  });

  it('rejects an unknown referral code', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', freshIp())
      .send({
        firstName: 'No',
        lastName: 'Referrer',
        email: uniqueEmail('noref'),
        phoneNumber: '0821234567',
        userType: 'CLIENT',
        referredBy: 'DOES-NOT-EXIST',
      })
      .expect(400);

    expect(response.body.message).toContain('Referral code was not found.');
  });

  it('rejects self-referral', async () => {
    const email = uniqueEmail('self-ref');
    const ip = freshIp();

    const signup = await request(app.getHttpServer())
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', ip)
      .send({
        firstName: 'Self',
        lastName: 'Referrer',
        email,
        phoneNumber: '0821234567',
        userType: 'CLIENT',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', ip)
      .send({
        firstName: 'Self',
        lastName: 'Referrer',
        email,
        phoneNumber: '0821234567',
        userType: 'CLIENT',
        referredBy: signup.body.data.referralCode,
      })
      .expect(400);

    expect(response.body.message).toContain('You cannot refer yourself.');
  });

  it('flags a duplicate insider signup and preserves the founding position', async () => {
    const email = uniqueEmail('dup-insider');
    const ip = freshIp();
    const payload = {
      firstName: 'Dup',
      lastName: 'Insider',
      email,
      phoneNumber: '0821234567',
      userType: 'CLIENT' as const,
    };

    const first = await request(app.getHttpServer())
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', ip)
      .send(payload)
      .expect(201);

    const second = await request(app.getHttpServer())
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', ip)
      .send(payload)
      .expect(201);

    expect(first.body.data.duplicate).toBe(false);
    expect(second.body.data.duplicate).toBe(true);
    expect(second.body.data.foundingPosition).toBe(
      first.body.data.foundingPosition,
    );
  });

  it('returns insider stats', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/prelaunch/stats')
      .expect(200);

    expect(typeof response.body.data.insiderCount).toBe('number');
    expect(response.body.data.total).toBe(100);
  });

  it('looks up referral codes by validity', async () => {
    const ip = freshIp();

    const unknown = await request(app.getHttpServer())
      .get('/api/prelaunch/referrals/DOES-NOT-EXIST')
      .expect(200);
    expect(unknown.body.data.valid).toBe(false);

    const signup = await request(app.getHttpServer())
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', ip)
      .send({
        firstName: 'Referral',
        lastName: 'Owner',
        email: uniqueEmail('ref-owner'),
        phoneNumber: '0821234567',
        userType: 'CLIENT',
      })
      .expect(201);

    const known = await request(app.getHttpServer())
      .get(`/api/prelaunch/referrals/${signup.body.data.referralCode}`)
      .expect(200);

    expect(known.body.data.valid).toBe(true);
    expect(known.body.data.referrerFirstName).toBe('Referral');
    expect(known.body.data.referrerVerified).toBe(false);
  });

  // This test intentionally exhausts the per-IP rate-limit budget
  // (`prelaunch-lead:<ip>`, 5 requests/60s) used by both /leads and /insiders.
  // It uses its own dedicated IP (not freshIp(), which every other test in
  // this file already uses once or twice) so it reliably starts from a clean
  // budget regardless of test order.
  it('enforces per-IP rate limiting on prelaunch signups', async () => {
    const ip = '10.10.99.99';
    let throttled = false;

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const response = await request(app.getHttpServer())
        .post('/api/prelaunch/leads')
        .set('X-Forwarded-For', ip)
        .send({ email: uniqueEmail(`throttle-${attempt}`) });

      if (response.status === 429) {
        throttled = true;
        break;
      }

      expect(response.status).toBe(201);
    }

    expect(throttled).toBe(true);
  });
});
