import { Test, TestingModule } from '@nestjs/testing';
import { MailerService } from '../mailer/mailer.service';
import { PrismaService } from '../prisma/prisma.service';
import { RateLimitService } from '../rate-limit/rate-limit.service';
import { PrelaunchService } from './prelaunch.service';
import { CreateInsiderDto } from './dto/create-insider.dto';

type CreatedLeadData = {
  marketingConsent: boolean;
  marketingConsentAt: Date | null;
  [key: string]: unknown;
};

describe('PrelaunchService', () => {
  let service: PrelaunchService;
  let createMock: jest.Mock;
  let topLevelCountMock: jest.Mock;

  const baseInput: CreateInsiderDto = {
    firstName: 'Jo',
    lastName: 'Doe',
    email: 'jo@example.com',
    phoneNumber: '+27820000000',
    userType: 'CLIENT',
  };

  function buildPrismaMock() {
    createMock = jest.fn(({ data }: { data: CreatedLeadData }) =>
      Promise.resolve({
        id: 'lead-1',
        createdAt: new Date('2026-08-23T00:00:00.000Z'),
        insiderStatus: 'PENDING',
        instagramFollowed: false,
        tiktokFollowed: false,
        referralCount: 0,
        verifiedAt: null,
        ...data,
      }),
    );

    // Top-level count() backs both getStats() and computeFoundingPosition()
    // when called outside a transaction (the duplicate-signup path). Keyed
    // off the where clause so getStats' two parallel queries resolve to
    // different, independently-assertable numbers.
    topLevelCountMock = jest.fn(
      ({ where }: { where?: { userType?: string } } = {}) => {
        if (where?.userType === 'ARTIST') return Promise.resolve(7);
        return Promise.resolve(23);
      },
    );

    return {
      prelaunchLead: {
        findUnique: jest.fn().mockResolvedValue(null),
        count: topLevelCountMock,
      },
      $transaction: jest.fn(
        async (callback: (tx: unknown) => Promise<unknown>) =>
          callback({
            prelaunchLead: {
              create: createMock,
              count: jest.fn().mockResolvedValue(0),
            },
            $executeRaw: jest.fn().mockResolvedValue(1),
          }),
      ),
    };
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PrelaunchService,
        { provide: PrismaService, useValue: buildPrismaMock() },
        {
          provide: RateLimitService,
          useValue: {
            consume: jest.fn().mockResolvedValue({
              allowed: true,
              currentCount: 1,
              resetAtMs: 0,
            }),
          },
        },
        {
          provide: MailerService,
          useValue: {
            sendInsiderWelcome: jest.fn().mockResolvedValue(undefined),
          },
        },
      ],
    }).compile();

    service = module.get(PrelaunchService);
  });

  describe('marketing consent', () => {
    it('persists marketingConsent=true with a timestamp when explicitly opted in', async () => {
      const result = await service.createInsider({
        ...baseInput,
        marketingConsent: true,
      });

      expect(result.duplicate).toBe(false);
      expect(createMock).toHaveBeenCalledTimes(1);
      const data = createMock.mock.calls[0][0].data as CreatedLeadData;
      expect(data.marketingConsent).toBe(true);
      expect(data.marketingConsentAt).toBeInstanceOf(Date);
    });

    it('persists marketingConsent=false with no timestamp when the field is omitted', async () => {
      const result = await service.createInsider({ ...baseInput });

      expect(result.duplicate).toBe(false);
      const data = createMock.mock.calls[0][0].data as CreatedLeadData;
      expect(data.marketingConsent).toBe(false);
      expect(data.marketingConsentAt).toBeNull();
    });

    it('persists marketingConsent=false with no timestamp when explicitly declined', async () => {
      await service.createInsider({ ...baseInput, marketingConsent: false });

      const data = createMock.mock.calls[0][0].data as CreatedLeadData;
      expect(data.marketingConsent).toBe(false);
      expect(data.marketingConsentAt).toBeNull();
    });

    it('signup succeeds identically whether or not marketing consent is given', async () => {
      const withConsent = await service.createInsider({
        ...baseInput,
        email: 'a@example.com',
        marketingConsent: true,
      });
      const withoutConsent = await service.createInsider({
        ...baseInput,
        email: 'b@example.com',
      });

      expect(withConsent.duplicate).toBe(false);
      expect(withoutConsent.duplicate).toBe(false);
    });
  });

  describe('founding vs waitlist counts', () => {
    it('counts total waitlist signups independently of the founding count', async () => {
      const stats = await service.getStats();

      expect(stats.insiderCount).toBe(23);
      expect(stats.total).toBe(100);
    });

    it('counts founding signups filtered to the ARTIST (creative) track', async () => {
      const stats = await service.getStats();

      expect(stats.foundingCount).toBe(7);
    });

    it('never derives one number from the other — both counts come from distinct queries', async () => {
      await service.getStats();

      const whereClausesUsed = topLevelCountMock.mock.calls.map(
        (call: [{ where?: { userType?: string } }]) => call[0]?.where,
      );
      expect(whereClausesUsed).toContainEqual({ source: 'INSIDER_PROGRAMME' });
      expect(whereClausesUsed).toContainEqual({
        source: 'INSIDER_PROGRAMME',
        userType: 'ARTIST',
      });
    });
  });
});
