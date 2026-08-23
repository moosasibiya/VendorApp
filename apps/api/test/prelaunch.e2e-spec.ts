import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { loadEnvironment } from '../src/env';
import { configureApp } from '../src/main';

// Every request below sets a distinct X-Forwarded-For so each test gets its
// own `prelaunch-lead:<ip>` rate-limit bucket (5 requests/60s) instead of all
// tests competing for one shared budget. TRUST_PROXY is enabled below so
// Express honors the header in this suite.
let nextTestIp = 1;
function freshIp(): string {
  nextTestIp += 1;
  return `10.10.0.${nextTestIp}`;
}

// Every non-GET request is CSRF-checked (double-submit cookie/header), same
// as the real web client (see lib/api.ts's ensureCsrfToken). Each test gets
// its own agent so its CSRF cookie doesn't leak into other tests.
async function agentWithCsrfToken(app: INestApplication) {
  const agent = request.agent(app.getHttpServer());
  const response = await agent.get('/api/auth/csrf').expect(200);
  const csrfToken = response.body.csrfToken as string;
  return { agent, csrfToken };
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

  it('creates an insider signup and returns a referral code and invite link', async () => {
    const email = uniqueEmail('insider');
    const ip = freshIp();
    const { agent, csrfToken } = await agentWithCsrfToken(app);

    const response = await agent
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', ip)
      .set('X-CSRF-Token', csrfToken)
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
    // No marketingConsent sent — must persist as false with no timestamp,
    // never inferred from anything else on the signup.
    expect(response.body.data.marketingConsent).toBe(false);
    expect(response.body.data.marketingConsentAt).toBeNull();
  });

  it('persists an explicit marketing-consent opt-in with a timestamp', async () => {
    const { agent, csrfToken } = await agentWithCsrfToken(app);

    const response = await agent
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', freshIp())
      .set('X-CSRF-Token', csrfToken)
      .send({
        firstName: 'Consenting',
        lastName: 'Person',
        email: uniqueEmail('consent'),
        phoneNumber: '0821234567',
        userType: 'CLIENT',
        marketingConsent: true,
      })
      .expect(201);

    expect(response.body.data.marketingConsent).toBe(true);
    expect(typeof response.body.data.marketingConsentAt).toBe('string');
  });

  it('rejects a mutation with a missing or mismatched CSRF token', async () => {
    const { agent } = await agentWithCsrfToken(app);

    await agent
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', freshIp())
      .send({
        firstName: 'No',
        lastName: 'Csrf',
        email: uniqueEmail('no-csrf'),
        phoneNumber: '0821234567',
        userType: 'CLIENT',
      })
      .expect(403);

    await agent
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', freshIp())
      .set('X-CSRF-Token', 'not-the-real-token')
      .send({
        firstName: 'Wrong',
        lastName: 'Csrf',
        email: uniqueEmail('wrong-csrf'),
        phoneNumber: '0821234567',
        userType: 'CLIENT',
      })
      .expect(403);
  });

  it('rejects an invalid phone number', async () => {
    const { agent, csrfToken } = await agentWithCsrfToken(app);

    await agent
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', freshIp())
      .set('X-CSRF-Token', csrfToken)
      .send({
        firstName: 'Bad',
        lastName: 'Phone',
        email: uniqueEmail('badphone'),
        phoneNumber: 'abcdefg',
        userType: 'CLIENT',
      })
      .expect(400);
  });

  it('rejects a missing required field', async () => {
    const { agent, csrfToken } = await agentWithCsrfToken(app);

    await agent
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', freshIp())
      .set('X-CSRF-Token', csrfToken)
      .send({
        lastName: 'NoFirstName',
        email: uniqueEmail('missing-field'),
        phoneNumber: '0821234567',
        userType: 'CLIENT',
      })
      .expect(400);
  });

  it('rejects an unrecognized field', async () => {
    const { agent, csrfToken } = await agentWithCsrfToken(app);

    await agent
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', freshIp())
      .set('X-CSRF-Token', csrfToken)
      .send({
        firstName: 'Extra',
        lastName: 'Field',
        email: uniqueEmail('extra-field'),
        phoneNumber: '0821234567',
        userType: 'CLIENT',
        isAdmin: true,
      })
      .expect(400);
  });

  it('rejects an unknown referral code', async () => {
    const { agent, csrfToken } = await agentWithCsrfToken(app);

    const response = await agent
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', freshIp())
      .set('X-CSRF-Token', csrfToken)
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
    const { agent, csrfToken } = await agentWithCsrfToken(app);

    const signup = await agent
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', ip)
      .set('X-CSRF-Token', csrfToken)
      .send({
        firstName: 'Self',
        lastName: 'Referrer',
        email,
        phoneNumber: '0821234567',
        userType: 'CLIENT',
      })
      .expect(201);

    const response = await agent
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', ip)
      .set('X-CSRF-Token', csrfToken)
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
    const { agent, csrfToken } = await agentWithCsrfToken(app);
    const payload = {
      firstName: 'Dup',
      lastName: 'Insider',
      email,
      phoneNumber: '0821234567',
      userType: 'CLIENT' as const,
    };

    const first = await agent
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', ip)
      .set('X-CSRF-Token', csrfToken)
      .send(payload)
      .expect(201);

    const second = await agent
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', ip)
      .set('X-CSRF-Token', csrfToken)
      .send(payload)
      .expect(201);

    expect(first.body.data.duplicate).toBe(false);
    expect(second.body.data.duplicate).toBe(true);
    expect(second.body.data.foundingPosition).toBe(
      first.body.data.foundingPosition,
    );
  });

  it('returns insider stats with a short public cache header', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/prelaunch/stats')
      .expect(200);

    expect(typeof response.body.data.insiderCount).toBe('number');
    expect(response.body.data.total).toBe(100);
    // foundingCount is a distinct query (ARTIST-track signups only) — never
    // the same figure as insiderCount reused/clamped.
    expect(typeof response.body.data.foundingCount).toBe('number');
    expect(response.headers['cache-control']).toBe('public, max-age=10');
  });

  it('counts founding signups independently of total waitlist signups', async () => {
    const before = await request(app.getHttpServer())
      .get('/api/prelaunch/stats')
      .expect(200);

    // A CLIENT signup grows the waitlist total but must not grow the
    // founding (creative-track) count.
    const { agent, csrfToken } = await agentWithCsrfToken(app);
    await agent
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', freshIp())
      .set('X-CSRF-Token', csrfToken)
      .send({
        firstName: 'Client',
        lastName: 'Signup',
        email: uniqueEmail('client-not-founding'),
        phoneNumber: '0821234567',
        userType: 'CLIENT',
      })
      .expect(201);

    // Bypass the 10s stats cache so this assertion isn't flaky under CI
    // timing — wait it out rather than poking private service state.
    await new Promise((resolve) => setTimeout(resolve, 10_100));

    const after = await request(app.getHttpServer())
      .get('/api/prelaunch/stats')
      .expect(200);

    expect(after.body.data.insiderCount).toBe(
      before.body.data.insiderCount + 1,
    );
    expect(after.body.data.foundingCount).toBe(before.body.data.foundingCount);
  }, 15_000);

  it('serves a short-lived cached stats count instead of hitting the database on every request', async () => {
    const before = await request(app.getHttpServer())
      .get('/api/prelaunch/stats')
      .expect(200);

    const { agent, csrfToken } = await agentWithCsrfToken(app);
    await agent
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', freshIp())
      .set('X-CSRF-Token', csrfToken)
      .send({
        firstName: 'Cache',
        lastName: 'Window',
        email: uniqueEmail('cache-window'),
        phoneNumber: '0821234567',
        userType: 'CLIENT',
      })
      .expect(201);

    // Within the cache TTL, the new signup must not yet be reflected — this
    // is the tradeoff documented on PrelaunchService.getStats().
    const during = await request(app.getHttpServer())
      .get('/api/prelaunch/stats')
      .expect(200);
    expect(during.body.data.insiderCount).toBe(before.body.data.insiderCount);
  });

  // This test intentionally exhausts the per-IP rate-limit budget
  // (`prelaunch-lead:<ip>`, 5 requests/60s). It uses its own dedicated IP
  // (not freshIp(), which every other test in this file already uses once or
  // twice) so it reliably starts from a clean budget regardless of test order.
  it('enforces per-IP rate limiting on insider signups', async () => {
    const ip = '10.10.99.99';
    const { agent, csrfToken } = await agentWithCsrfToken(app);
    let throttled = false;

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const response = await agent
        .post('/api/prelaunch/insiders')
        .set('X-Forwarded-For', ip)
        .set('X-CSRF-Token', csrfToken)
        .send({
          firstName: 'Throttle',
          lastName: 'Test',
          email: uniqueEmail(`throttle-${attempt}`),
          phoneNumber: '0821234567',
          userType: 'CLIENT',
        });

      if (response.status === 429) {
        throttled = true;
        break;
      }

      expect(response.status).toBe(201);
    }

    expect(throttled).toBe(true);
  });

  // ─── Referral crediting ──────────────────────────────────────────────────

  it('credits the referrer exactly once for a valid referral', async () => {
    const referrerEmail = uniqueEmail('referrer-credit');
    const { agent: referrerAgent, csrfToken: referrerCsrf } =
      await agentWithCsrfToken(app);
    const referrerSignup = await referrerAgent
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', freshIp())
      .set('X-CSRF-Token', referrerCsrf)
      .send({
        firstName: 'Referrer',
        lastName: 'One',
        email: referrerEmail,
        phoneNumber: '0821234567',
        userType: 'CLIENT',
      })
      .expect(201);
    const referralCode = referrerSignup.body.data.referralCode as string;

    const { agent: referredAgent, csrfToken: referredCsrf } =
      await agentWithCsrfToken(app);
    await referredAgent
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', freshIp())
      .set('X-CSRF-Token', referredCsrf)
      .send({
        firstName: 'Referred',
        lastName: 'Person',
        email: uniqueEmail('referred'),
        phoneNumber: '0821234568',
        userType: 'CLIENT',
        referredBy: referralCode,
      })
      .expect(201);

    const referrerRow = await prisma.prelaunchLead.findUniqueOrThrow({
      where: { email: referrerEmail },
    });
    expect(referrerRow.referralCount).toBe(1);
    expect(referrerRow.referralCreditedAt).not.toBeNull();
  });

  it('does not double-credit the referrer when the referred signup is retried as a duplicate', async () => {
    const referrerEmail = uniqueEmail('referrer-retry');
    const { agent: referrerAgent, csrfToken: referrerCsrf } =
      await agentWithCsrfToken(app);
    const referrerSignup = await referrerAgent
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', freshIp())
      .set('X-CSRF-Token', referrerCsrf)
      .send({
        firstName: 'Referrer',
        lastName: 'Retry',
        email: referrerEmail,
        phoneNumber: '0821234567',
        userType: 'CLIENT',
      })
      .expect(201);
    const referralCode = referrerSignup.body.data.referralCode as string;

    const referredIp = freshIp();
    const { agent: referredAgent, csrfToken: referredCsrf } =
      await agentWithCsrfToken(app);
    const payload = {
      firstName: 'Referred',
      lastName: 'Retry',
      email: uniqueEmail('referred-retry'),
      phoneNumber: '0821234568',
      userType: 'CLIENT' as const,
      referredBy: referralCode,
    };

    const first = await referredAgent
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', referredIp)
      .set('X-CSRF-Token', referredCsrf)
      .send(payload)
      .expect(201);
    expect(first.body.data.duplicate).toBe(false);

    // Same person, same referral code, resubmitted — the existing duplicate
    // branch handles this and must not touch the referrer's count again.
    const second = await referredAgent
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', referredIp)
      .set('X-CSRF-Token', referredCsrf)
      .send(payload)
      .expect(201);
    expect(second.body.data.duplicate).toBe(true);

    const referrerRow = await prisma.prelaunchLead.findUniqueOrThrow({
      where: { email: referrerEmail },
    });
    expect(referrerRow.referralCount).toBe(1);
  });

  it('credits the referrer exactly once even when the same referred email signs up concurrently', async () => {
    const referrerEmail = uniqueEmail('referrer-concurrent-dup');
    const { agent: referrerAgent, csrfToken: referrerCsrf } =
      await agentWithCsrfToken(app);
    const referrerSignup = await referrerAgent
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', freshIp())
      .set('X-CSRF-Token', referrerCsrf)
      .send({
        firstName: 'Referrer',
        lastName: 'Concurrent',
        email: referrerEmail,
        phoneNumber: '0821234567',
        userType: 'CLIENT',
      })
      .expect(201);
    const referralCode = referrerSignup.body.data.referralCode as string;

    const referredEmail = uniqueEmail('referred-concurrent-dup');
    const referredIp = freshIp();
    const { agent: referredAgent, csrfToken: referredCsrf } =
      await agentWithCsrfToken(app);
    const payload = {
      firstName: 'Referred',
      lastName: 'Concurrent',
      email: referredEmail,
      phoneNumber: '0821234568',
      userType: 'CLIENT' as const,
      referredBy: referralCode,
    };

    // Real concurrency, not sequential awaits: both requests are in flight
    // against the same running Postgres instance at once, which is the only
    // way to exercise the unique-constraint race this test targets.
    const [a, b] = await Promise.all([
      referredAgent
        .post('/api/prelaunch/insiders')
        .set('X-Forwarded-For', referredIp)
        .set('X-CSRF-Token', referredCsrf)
        .send(payload),
      referredAgent
        .post('/api/prelaunch/insiders')
        .set('X-Forwarded-For', referredIp)
        .set('X-CSRF-Token', referredCsrf)
        .send(payload),
    ]);

    // Both requests must resolve cleanly — one as the winner, one as a
    // duplicate — never a crash and never two distinct rows for one email.
    expect([a.status, b.status].sort()).toEqual([201, 201]);
    const duplicateFlags = [
      a.body.data.duplicate,
      b.body.data.duplicate,
    ].sort();
    expect(duplicateFlags).toEqual([false, true]);

    const referredRows = await prisma.prelaunchLead.findMany({
      where: { emailNormalized: referredEmail.toLowerCase() },
    });
    expect(referredRows).toHaveLength(1);

    const referrerRow = await prisma.prelaunchLead.findUniqueOrThrow({
      where: { email: referrerEmail },
    });
    expect(referrerRow.referralCount).toBe(1);
  });

  it('credits a referrer exactly once per distinct referral under concurrent load', async () => {
    const referrerEmail = uniqueEmail('referrer-fanout');
    const { agent: referrerAgent, csrfToken: referrerCsrf } =
      await agentWithCsrfToken(app);
    const referrerSignup = await referrerAgent
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', freshIp())
      .set('X-CSRF-Token', referrerCsrf)
      .send({
        firstName: 'Referrer',
        lastName: 'Fanout',
        email: referrerEmail,
        phoneNumber: '0821234567',
        userType: 'CLIENT',
      })
      .expect(201);
    const referralCode = referrerSignup.body.data.referralCode as string;

    const concurrentSignups = 6;
    const results = await Promise.all(
      Array.from({ length: concurrentSignups }, async (_, index) => {
        const { agent, csrfToken } = await agentWithCsrfToken(app);
        return agent
          .post('/api/prelaunch/insiders')
          .set('X-Forwarded-For', freshIp())
          .set('X-CSRF-Token', csrfToken)
          .send({
            firstName: 'Fan',
            lastName: `Out${index}`,
            email: uniqueEmail(`fanout-${index}`),
            phoneNumber: '0821234568',
            userType: 'CLIENT',
            referredBy: referralCode,
          });
      }),
    );

    expect(results.every((r) => r.status === 201)).toBe(true);

    const referrerRow = await prisma.prelaunchLead.findUniqueOrThrow({
      where: { email: referrerEmail },
    });
    expect(referrerRow.referralCount).toBe(concurrentSignups);
  });

  it('moves a referrer ahead of an earlier signup once credited', async () => {
    const { agent: earlyAgent, csrfToken: earlyCsrf } =
      await agentWithCsrfToken(app);
    await earlyAgent
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', freshIp())
      .set('X-CSRF-Token', earlyCsrf)
      .send({
        firstName: 'Early',
        lastName: 'Signup',
        email: uniqueEmail('early-position'),
        phoneNumber: '0821234567',
        userType: 'CLIENT',
      })
      .expect(201);

    const { agent: laterAgent, csrfToken: laterCsrf } =
      await agentWithCsrfToken(app);
    const laterEmail = uniqueEmail('later-position');
    const laterSignup = await laterAgent
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', freshIp())
      .set('X-CSRF-Token', laterCsrf)
      .send({
        firstName: 'Later',
        lastName: 'Signup',
        email: laterEmail,
        phoneNumber: '0821234568',
        userType: 'CLIENT',
      })
      .expect(201);
    const laterCode = laterSignup.body.data.referralCode as string;

    // Tied on referralCount (both 0), so the earlier signup ranks first.
    expect(laterSignup.body.data.foundingPosition).toBe(2);

    const { agent: referredAgent, csrfToken: referredCsrf } =
      await agentWithCsrfToken(app);
    await referredAgent
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', freshIp())
      .set('X-CSRF-Token', referredCsrf)
      .send({
        firstName: 'Referred',
        lastName: 'ByLater',
        email: uniqueEmail('referred-by-later'),
        phoneNumber: '0821234569',
        userType: 'CLIENT',
        referredBy: laterCode,
      })
      .expect(201);

    // Resubmit the later signup (duplicate path) to read its now-current
    // position after being credited with one referral.
    const laterAgain = await laterAgent
      .post('/api/prelaunch/insiders')
      .set('X-Forwarded-For', freshIp())
      .set('X-CSRF-Token', laterCsrf)
      .send({
        firstName: 'Later',
        lastName: 'Signup',
        email: laterEmail,
        phoneNumber: '0821234568',
        userType: 'CLIENT',
      })
      .expect(201);

    expect(laterAgain.body.data.duplicate).toBe(true);
    expect(laterAgain.body.data.foundingPosition).toBe(1);
  });
});
