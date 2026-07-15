import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaClient } from '@prisma/client';
import { authenticator } from 'otplib';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { AuthTokenService } from '../src/auth/auth-token.service';
import { loadEnvironment } from '../src/env';
import { configureApp } from '../src/main';

// Every request below sets a distinct X-Forwarded-For so each test gets its
// own `auth:<scope>:<ip>` rate-limit bucket (signup and login each allow 5
// requests/60s per IP — see AuthService.enforceAuthRateLimit) instead of all
// tests in this file competing for one shared budget. TRUST_PROXY is enabled
// below so Express honors the header in this suite.
let nextTestIp = 1;
function freshIp(): string {
  nextTestIp += 1;
  return `10.20.0.${nextTestIp}`;
}

describe('API Security Flows (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  let authTokenService: AuthTokenService;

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
    // Hard assignment, not `??=`: loadEnvironment() above already loads this
    // from a developer's real .env if present (e.g. REQUIRE_EMAIL_VERIFICATION=true
    // for manual testing), which would otherwise silently defeat a nullish-assignment
    // default and break every test here that assumes signup auto-establishes a session.
    process.env.REQUIRE_EMAIL_VERIFICATION = 'false';
    process.env.TRUST_PROXY = 'true';
    prisma = new PrismaClient();
    await prisma.$connect();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    authTokenService = moduleFixture.get(AuthTokenService);
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  beforeEach(async () => {
    await prisma.authAuditEvent.deleteMany();
    await prisma.booking.deleteMany();
    await prisma.artist.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  it('enforces CSRF for authenticated mutations and supports login/logout', async () => {
    const agent = request.agent(app.getHttpServer());
    const ip = freshIp();
    const email = `csrf.${Date.now()}@example.com`;
    const password = 'simple123';

    await agent
      .post('/api/auth/signup')
      .set('X-Forwarded-For', ip)
      .send({
        fullName: 'CSRF Test User',
        username: `csrf_${Date.now()}`,
        email,
        password,
        accountType: 'CLIENT',
      });

    await agent.get('/api/auth/me').set('X-Forwarded-For', ip).expect(200);

    // A booking needs a real, live, available artist to book against
    // (BookingsService.create looks it up by artistId).
    const bookingArtist = await prisma.artist.create({
      data: {
        slug: `csrf-artist-${Date.now()}`,
        displayName: 'CSRF Artist',
        name: 'CSRF Artist',
        role: 'Photographer',
        location: 'Cape Town',
        isLive: true,
        hourlyRate: 1500,
      },
    });
    const eventDate = new Date(
      Date.now() + 30 * 24 * 60 * 60 * 1000,
    ).toISOString();
    const bookingPayload = {
      artistId: bookingArtist.id,
      title: 'CSRF Test Booking',
      description: 'Booking created to exercise CSRF enforcement.',
      eventDate,
      location: 'Cape Town',
    };

    await agent
      .post('/api/bookings')
      .set('X-Forwarded-For', ip)
      .send(bookingPayload)
      .expect(403);

    const csrfToken = await getCsrfToken(agent, ip);

    // Bookings require onboarding to be complete (OnboardingCompleteGuard) —
    // finish it here so this test can isolate CSRF behavior specifically.
    await agent
      .patch('/api/users/me/onboarding/client')
      .set('X-Forwarded-For', ip)
      .set('X-CSRF-Token', csrfToken)
      .send({
        fullName: 'CSRF Test User',
        location: 'Cape Town',
        eventTypes: ['Wedding'],
      })
      .expect(200);

    await agent
      .post('/api/bookings')
      .set('X-Forwarded-For', ip)
      .set('X-CSRF-Token', csrfToken)
      .send(bookingPayload)
      .expect(201);

    await agent
      .post('/api/auth/logout')
      .set('X-Forwarded-For', ip)
      .set('X-CSRF-Token', csrfToken)
      .expect(201);
    await agent.get('/api/auth/me').set('X-Forwarded-For', ip).expect(401);
  });

  it('supports password reset flow', async () => {
    const agent = request.agent(app.getHttpServer());
    const ip = freshIp();
    const email = `reset.${Date.now()}@example.com`;
    const oldPassword = 'simple123';
    const newPassword = 'newpass123';

    await agent
      .post('/api/auth/signup')
      .set('X-Forwarded-For', ip)
      .send({
        fullName: 'Reset Test User',
        username: `reset_${Date.now()}`,
        email,
        password: oldPassword,
        accountType: 'CLIENT',
      });

    const resetRequest = await request(app.getHttpServer())
      .post('/api/auth/password/forgot')
      .set('X-Forwarded-For', ip)
      .send({ email })
      .expect(201);

    const resetToken = resetRequest.body.resetToken as string | undefined;
    expect(typeof resetToken).toBe('string');
    expect(resetToken).toBeTruthy();

    await request(app.getHttpServer())
      .post('/api/auth/password/reset')
      .set('X-Forwarded-For', ip)
      .send({
        token: resetToken,
        newPassword,
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/auth/login')
      .set('X-Forwarded-For', ip)
      .send({ email, password: oldPassword })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/auth/login')
      .set('X-Forwarded-For', ip)
      .send({ email, password: newPassword })
      .expect(201);
  });

  it('verifies email links and allows login afterwards', async () => {
    const ip = freshIp();
    const email = `verify.${Date.now()}@example.com`;
    const password = 'simple123';

    await request(app.getHttpServer())
      .post('/api/auth/signup')
      .set('X-Forwarded-For', ip)
      .send({
        fullName: 'Verify Test User',
        username: `verify_${Date.now()}`,
        email,
        password,
        accountType: 'CLIENT',
      })
      .expect(201);

    const createdUser = await prisma.user.findUnique({
      where: { emailNormalized: email.toLowerCase() },
      select: {
        id: true,
        email: true,
        isEmailVerified: true,
      },
    });

    expect(createdUser?.isEmailVerified).toBe(false);

    const verificationToken = authTokenService.signPayload({
      sub: createdUser!.id,
      email: createdUser!.email,
      purpose: 'email_verification' as const,
    });

    const verifyResponse = await request(app.getHttpServer())
      .get(
        `/api/auth/verify-email?token=${encodeURIComponent(verificationToken)}`,
      )
      .expect(200);

    expect(verifyResponse.body.success).toBe(true);
    expect(verifyResponse.body.email).toBe(email);

    const redirectResponse = await request(app.getHttpServer())
      .get(
        `/api/auth/verify-email?token=${encodeURIComponent(verificationToken)}&redirect=1`,
      )
      .expect(302);

    expect(redirectResponse.headers.location).toContain('/login?verified=1');

    const verifiedUser = await prisma.user.findUnique({
      where: { id: createdUser!.id },
      select: { isEmailVerified: true },
    });

    expect(verifiedUser?.isEmailVerified).toBe(true);

    await request(app.getHttpServer())
      .post('/api/auth/login')
      .set('X-Forwarded-For', ip)
      .send({ email, password })
      .expect(201);
  });

  it('supports MFA setup, enable, and backup code consumption', async () => {
    const agent = request.agent(app.getHttpServer());
    const ip = freshIp();
    const email = `mfa.${Date.now()}@example.com`;
    const password = 'simple123';

    await agent
      .post('/api/auth/signup')
      .set('X-Forwarded-For', ip)
      .send({
        fullName: 'MFA Test User',
        username: `mfa_${Date.now()}`,
        email,
        password,
        accountType: 'CLIENT',
      });

    const csrfToken = await getCsrfToken(agent, ip);
    const setup = await agent
      .post('/api/auth/mfa/setup')
      .set('X-Forwarded-For', ip)
      .set('X-CSRF-Token', csrfToken)
      .expect(201);
    const secret = setup.body.secret as string;
    expect(secret).toBeTruthy();
    expect(setup.body.otpauthUrl).toContain('otpauth://');

    const otpCode = authenticator.generate(secret);
    const enable = await agent
      .post('/api/auth/mfa/enable')
      .set('X-Forwarded-For', ip)
      .set('X-CSRF-Token', csrfToken)
      .send({ code: otpCode })
      .expect(201);

    const backupCodes = enable.body.backupCodes as string[];
    expect(Array.isArray(backupCodes)).toBe(true);
    expect(backupCodes.length).toBeGreaterThan(0);

    await agent
      .post('/api/auth/logout')
      .set('X-Forwarded-For', ip)
      .set('X-CSRF-Token', csrfToken)
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/auth/login')
      .set('X-Forwarded-For', ip)
      .send({ email, password })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/auth/login')
      .set('X-Forwarded-For', ip)
      .send({ email, password, backupCode: backupCodes[0] })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/auth/login')
      .set('X-Forwarded-For', ip)
      .send({ email, password, backupCode: backupCodes[0] })
      .expect(401);
  });

  it('creates and loads an artist onboarding profile for creative accounts', async () => {
    const agent = request.agent(app.getHttpServer());
    const ip = freshIp();
    const email = `artist.${Date.now()}@example.com`;
    const password = 'simple123';

    await agent
      .post('/api/auth/signup')
      .set('X-Forwarded-For', ip)
      .send({
        fullName: 'Artist Onboarding User',
        username: `artist_${Date.now()}`,
        email,
        password,
        accountType: 'CREATIVE',
      });

    const csrfToken = await getCsrfToken(agent, ip);
    const saveResponse = await agent
      .put('/api/artists/me/profile')
      .set('X-Forwarded-For', ip)
      .set('X-CSRF-Token', csrfToken)
      .send({
        displayName: 'Studio Test',
        role: 'Wedding Photographer',
        location: 'Cape Town',
        bio: 'Wedding photographer capturing intimate and editorial celebrations across South Africa.',
        services: ['Photography', 'Content Creation'],
        specialties: ['Weddings', 'Editorial'],
        pricingSummary: 'Portraits from R3,500. Weddings from R12,000.',
        availabilitySummary: 'Available nationwide with two weeks notice.',
        portfolioLinks: ['https://example.com/portfolio'],
      })
      .expect(200);

    expect(saveResponse.body.slug).toContain('artist');
    expect(saveResponse.body.name).toBe('Studio Test');
    expect(saveResponse.body.services).toEqual([
      'Photography',
      'Content Creation',
    ]);

    // Public slug lookup requires isLive (set only after admin approval —
    // see ArtistsService.findBySlug and the admin artist-application review
    // flow). Simulate that approval directly rather than exercising the full
    // admin flow, which is out of scope for this onboarding-focused test.
    await prisma.artist.update({
      where: { slug: saveResponse.body.slug as string },
      data: { isLive: true },
    });

    await agent
      .get('/api/artists/me/profile')
      .set('X-Forwarded-For', ip)
      .expect(200);
    await request(app.getHttpServer())
      .get(`/api/artists/${saveResponse.body.slug as string}`)
      .set('X-Forwarded-For', ip)
      .expect(200);
  });

  it('persists auth audit events for failed and successful logins', async () => {
    const ip = freshIp();
    const email = `audit.${Date.now()}@example.com`;
    const password = 'simple123';

    await request(app.getHttpServer())
      .post('/api/auth/signup')
      .set('X-Forwarded-For', ip)
      .send({
        fullName: 'Audit Test User',
        username: `audit_${Date.now()}`,
        email,
        password,
        accountType: 'CLIENT',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/auth/login')
      .set('X-Forwarded-For', ip)
      .send({ email, password: 'WrongPass#12345' })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/auth/login')
      .set('X-Forwarded-For', ip)
      .send({ email, password })
      .expect(201);

    const events = await prisma.authAuditEvent.findMany({
      where: { emailNormalized: email.toLowerCase() },
      select: { eventType: true, success: true },
      orderBy: { createdAt: 'asc' },
    });

    expect(
      events.some(
        (event) => event.eventType === 'login_failed' && !event.success,
      ),
    ).toBe(true);
    expect(
      events.some(
        (event) => event.eventType === 'login_success' && event.success,
      ),
    ).toBe(true);
  });

  it('enforces IP-based login throttling', async () => {
    const httpServer = app.getHttpServer();
    const baseBody = {
      email: 'ratelimit-user-not-found@example.com',
      password: 'AnyPass#12345',
    };

    let throttled = false;
    for (let attempt = 0; attempt < 25; attempt += 1) {
      const response = await request(httpServer)
        .post('/api/auth/login')
        .send(baseBody);
      if (response.status === 429) {
        throttled = true;
        break;
      }
      expect(response.status).toBe(401);
    }

    expect(throttled).toBe(true);
  });
});

async function getCsrfToken(
  agent: ReturnType<typeof request.agent>,
  ip: string,
): Promise<string> {
  const response = await agent
    .get('/api/auth/csrf')
    .set('X-Forwarded-For', ip)
    .expect(200);
  const token = response.body?.csrfToken as string | undefined;
  if (!token) {
    throw new Error('Expected csrfToken from /api/auth/csrf');
  }
  return token;
}
