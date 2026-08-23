import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { Prisma, PrelaunchLead, PrelaunchLeadInterest } from '@prisma/client';
import { MailerService } from '../mailer/mailer.service';
import { PrismaService } from '../prisma/prisma.service';
import { RateLimitService } from '../rate-limit/rate-limit.service';
import { CreateInsiderDto } from './dto/create-insider.dto';

type LeadContext = {
  ipAddress?: string | null;
  userAgent?: string | null;
};

// Minimal structural type satisfied by both PrismaService and a $transaction
// callback's tx client, so computeFoundingPosition can run on either.
type LeadRankClient = {
  prelaunchLead: {
    count: (args: { where: Prisma.PrelaunchLeadWhereInput }) => Promise<number>;
  };
};

@Injectable()
export class PrelaunchService {
  private readonly logger = new Logger(PrelaunchService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly rateLimitService: RateLimitService,
    private readonly mailerService: MailerService,
  ) {}

  async createInsider(input: CreateInsiderDto, context?: LeadContext) {
    await this.enforceLeadRateLimit(context?.ipAddress);

    const email = input.email.trim().toLowerCase();
    const phoneNumber = input.phoneNumber.trim();
    if (!/^\+?[0-9][0-9\s().-]{6,30}$/.test(phoneNumber)) {
      throw new HttpException(
        'Please enter a valid phone number.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const referredBy = input.referredBy
      ? input.referredBy.trim().toUpperCase()
      : null;
    const referrer = referredBy
      ? await this.prisma.prelaunchLead.findUnique({
          where: { referralCode: referredBy },
        })
      : null;
    if (referredBy && !referrer) {
      throw new HttpException(
        'Referral code was not found.',
        HttpStatus.BAD_REQUEST,
      );
    }
    if (referrer?.emailNormalized === email) {
      throw new HttpException(
        'You cannot refer yourself.',
        HttpStatus.BAD_REQUEST,
      );
    }

    // Check for an existing signup by this email
    const existing = await this.prisma.prelaunchLead.findUnique({
      where: { emailNormalized: email },
    });
    if (existing) {
      return this.toDuplicateResponse(existing);
    }

    const referralCode = await this.generateReferralCode(input.firstName);
    const marketingConsent = input.marketingConsent === true;

    let lead: PrelaunchLead;
    let foundingPosition: number;
    try {
      const result = await this.prisma.$transaction(async (tx) => {
        // The email/emailNormalized unique constraint is what makes this whole
        // operation idempotent under concurrency: two simultaneous signups for
        // the same address race here, and only one create() can ever succeed.
        // Referral crediting below only ever runs for the winner (the loser
        // throws and is handled in the catch block), so a retried or duplicate
        // request can never credit a referrer twice.
        const newLead = await tx.prelaunchLead.create({
          data: {
            email,
            emailNormalized: email,
            name: `${input.firstName.trim()} ${input.lastName.trim()}`.trim(),
            firstName: input.firstName.trim(),
            lastName: input.lastName.trim(),
            phoneNumber,
            userType: input.userType,
            referralCode,
            referredBy: referredBy ?? null,
            // Marks this signup's referral bonus as already applied. This row
            // is only ever created once (guarded by the unique constraint
            // above), so there's no future path that re-runs this block for
            // the same lead and credits its referrer a second time.
            referralCreditedAt: referrer ? new Date() : null,
            // Set only when consent is true — omitted/false both persist as
            // false with no timestamp, since neither is a consent event.
            marketingConsent,
            marketingConsentAt: marketingConsent ? new Date() : null,
            interestType:
              input.userType === 'ARTIST'
                ? PrelaunchLeadInterest.CREATIVE
                : PrelaunchLeadInterest.CLIENT,
            source: 'INSIDER_PROGRAMME',
            ipAddress: context?.ipAddress ?? null,
            userAgent: context?.userAgent ?? null,
          },
        });

        if (referrer) {
          // Single atomic statement: referralCount always increments by
          // exactly one; referralCreditedAt is populated only the first time
          // (COALESCE leaves an existing value untouched). A plain
          // `col = col + 1` UPDATE is row-locked for its duration by Postgres
          // regardless of isolation level, so concurrent referrals of the same
          // person can't lose an update the way a read-then-write in
          // application code could.
          await tx.$executeRaw`
            UPDATE "prelaunch_leads"
            SET "referralCount" = "referralCount" + 1,
                "referralCreditedAt" = COALESCE("referralCreditedAt", NOW())
            WHERE id = ${referrer.id}
          `;
        }

        const position = await this.computeFoundingPosition(tx, newLead);
        return { lead: newLead, foundingPosition: position };
      });
      lead = result.lead;
      foundingPosition = result.foundingPosition;
    } catch (error) {
      if (this.isUniqueEmailViolation(error)) {
        // Lost a create-vs-create race against a concurrent request for this
        // exact email. The other request's insert won and the whole
        // transaction here rolled back (nothing was credited) — fall back to
        // the same duplicate response the early-return above would have given
        // if it had seen that row in time.
        const winner = await this.prisma.prelaunchLead.findUnique({
          where: { emailNormalized: email },
        });
        if (winner) {
          return this.toDuplicateResponse(winner);
        }
      }
      throw error;
    }

    const inviteLink = this.buildInviteLink(lead.referralCode);

    void this.mailerService
      .sendInsiderWelcome(lead.email, {
        firstName: lead.firstName,
        userType: lead.userType,
        referralCode: lead.referralCode,
        inviteLink,
      })
      .catch((error: unknown) => {
        this.logger.warn(
          JSON.stringify({
            type: 'insider_welcome_email_failed',
            insiderId: lead.id,
            error: error instanceof Error ? error.message : 'Unknown error',
          }),
        );
      });

    return this.toInsiderResponse(lead, false, foundingPosition);
  }

  private async toDuplicateResponse(existing: PrelaunchLead) {
    const foundingPosition = await this.computeFoundingPosition(
      this.prisma,
      existing,
    );
    return this.toInsiderResponse(existing, true, foundingPosition);
  }

  // foundingPosition is never stored — it's a live rank, recomputed on every
  // read from (referralCount DESC, createdAt ASC, id ASC): most-referrals-first,
  // ties broken by signup order and then by id for full determinism. A referral
  // credit therefore moves its referrer up the list the next time their
  // position is computed, with no separate "recalculate everyone" step needed.
  private async computeFoundingPosition(
    client: LeadRankClient,
    lead: { referralCount: number; createdAt: Date; id: string },
  ): Promise<number> {
    const ahead = await client.prelaunchLead.count({
      where: {
        source: 'INSIDER_PROGRAMME',
        OR: [
          { referralCount: { gt: lead.referralCount } },
          {
            referralCount: lead.referralCount,
            createdAt: { lt: lead.createdAt },
          },
          {
            referralCount: lead.referralCount,
            createdAt: lead.createdAt,
            id: { lt: lead.id },
          },
        ],
      },
    });
    return ahead + 1;
  }

  private isUniqueEmailViolation(error: unknown): boolean {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return false;
    if (error.code !== 'P2002') return false;
    const target = (error.meta as { target?: unknown } | undefined)?.target;
    const fields = Array.isArray(target) ? target : [target];
    return fields.some((f) => f === 'email' || f === 'emailNormalized');
  }

  private async enforceLeadRateLimit(ipAddress?: string | null): Promise<void> {
    const decision = await this.rateLimitService.consume(
      `prelaunch-lead:${ipAddress?.trim() || 'unknown'}`,
      5,
      60,
    );

    if (decision.allowed) {
      return;
    }

    throw new HttpException(
      'Too many launch update requests. Please try again shortly.',
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }

  private async generateReferralCode(firstName: string): Promise<string> {
    const prefix =
      (firstName || 'INSIDER')
        .normalize('NFKD')
        .replace(/[^\w\s-]/g, '')
        .replace(/[^a-zA-Z0-9]+/g, '')
        .slice(0, 16)
        .toUpperCase() || 'INSIDER';

    for (let attempt = 0; attempt < 8; attempt += 1) {
      const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
      const code = `${prefix}-${suffix}`;
      const existing = await this.prisma.prelaunchLead.findUnique({
        where: { referralCode: code },
        select: { id: true },
      });
      if (!existing) return code;
    }

    return `${prefix}-${Date.now().toString(36).slice(-6).toUpperCase()}`;
  }

  // Single source of truth for invite link construction.
  // Consumed by toInsiderResponse (API response) and sendInsiderWelcome (email).
  private buildInviteLink(referralCode: string): string {
    return `${this.getWebOrigin()}/insider/${encodeURIComponent(referralCode)}`;
  }

  private toInsiderResponse(
    lead: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
      phoneNumber: string;
      userType: string;
      referralCode: string;
      referredBy: string | null;
      insiderStatus: string;
      instagramFollowed: boolean;
      tiktokFollowed: boolean;
      referralCount: number;
      createdAt: Date;
      verifiedAt: Date | null;
      marketingConsent: boolean;
      marketingConsentAt: Date | null;
    },
    duplicate: boolean,
    foundingPosition: number,
  ) {
    return {
      id: lead.id,
      firstName: lead.firstName,
      lastName: lead.lastName,
      email: lead.email,
      phoneNumber: lead.phoneNumber,
      userType: lead.userType,
      referralCode: lead.referralCode,
      inviteLink: this.buildInviteLink(lead.referralCode),
      referredBy: lead.referredBy,
      insiderStatus: lead.insiderStatus,
      instagramFollowed: lead.instagramFollowed,
      tiktokFollowed: lead.tiktokFollowed,
      referralCount: lead.referralCount,
      foundingPosition,
      createdAt: lead.createdAt.toISOString(),
      verifiedAt: lead.verifiedAt?.toISOString() ?? null,
      marketingConsent: lead.marketingConsent,
      marketingConsentAt: lead.marketingConsentAt?.toISOString() ?? null,
      duplicate,
    };
  }

  // Short in-process TTL cache: /prelaunch/stats is public and polled by
  // every landing-page visit plus every successful signup event, so without
  // this a launch traffic spike turns straight into a COUNT(*) per request.
  // A few seconds of staleness is an explicit tradeoff the product accepts
  // (see Phase 6 of the launch report) — it never serves a cached error as
  // a real count, since a throw here skips the cache write below entirely.
  private statsCache: {
    value: { insiderCount: number; total: number; foundingCount: number };
    expiresAtMs: number;
  } | null = null;
  private static readonly STATS_CACHE_TTL_MS = 10_000;
  // Founding 100 capacity — a fixed programme cap, not the size of the
  // overall waitlist. See getFoundingCount() for what counts toward it.
  private static readonly FOUNDING_CAPACITY = 100;

  // Total Insider Programme signups, of any role. This is the public
  // "waitlist size" figure — independent of foundingCount below.
  private countWaitlistSignups(): Promise<number> {
    return this.prisma.prelaunchLead.count({
      where: { source: 'INSIDER_PROGRAMME' },
    });
  }

  // Founding 100 is a creative-only programme (its headline benefit — a
  // reduced commission rate — only means anything for a creative, who is the
  // one who pays commission). Every Insider Programme signup already
  // declares its role at signup time via `userType`, so that field is used
  // directly rather than adding a new one. This is a signup-role proxy, not
  // a real membership check: it does not yet require the creative to have
  // been through any acceptance/verification step, because that lifecycle
  // doesn't exist yet (see docs/VENDR_PRODUCT_SPEC.md — creator verification
  // is TARGET, not implemented). It also does not stop counting once past
  // 100 signups; the founding cap is enforced by the frontend's display
  // clamp today, not by this query.
  private countFoundingSignups(): Promise<number> {
    return this.prisma.prelaunchLead.count({
      where: { source: 'INSIDER_PROGRAMME', userType: 'ARTIST' },
    });
  }

  async getStats(): Promise<{
    insiderCount: number;
    total: number;
    foundingCount: number;
  }> {
    const now = Date.now();
    if (this.statsCache && this.statsCache.expiresAtMs > now) {
      return this.statsCache.value;
    }

    const [insiderCount, foundingCount] = await Promise.all([
      this.countWaitlistSignups(),
      this.countFoundingSignups(),
    ]);
    const value = {
      insiderCount,
      total: PrelaunchService.FOUNDING_CAPACITY,
      foundingCount,
    };
    this.statsCache = {
      value,
      expiresAtMs: now + PrelaunchService.STATS_CACHE_TTL_MS,
    };
    return value;
  }

  private getWebOrigin(): string {
    return (
      process.env.WEB_ORIGIN?.split(',')[0]?.trim() ||
      process.env.NEXT_PUBLIC_WEB_URL?.trim() ||
      'http://localhost:3000'
    ).replace(/\/+$/, '');
  }
}
