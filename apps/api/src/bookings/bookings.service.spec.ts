import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import {
  BookingStatus,
  BookingVerificationStatus,
  OnboardingFeeModel,
  PaymentStatus,
  PayoutStatus,
  UserRole,
} from '@prisma/client';
import { BookingsService } from './bookings.service';

// Characterization tests: these pin BookingsService's *current* observed
// behavior against a mocked Prisma boundary. Where behavior looks like a
// genuine bug rather than an intentional design choice, the test still
// documents what happens today and is marked with an AUDIT-FLAG comment
// rather than "fixed" - see the final remediation report for the list.

const NOW = new Date('2026-07-14T12:00:00.000Z');

function makeBooking(overrides: Record<string, any> = {}): any {
  return {
    id: 'bk-1',
    clientId: 'client-1',
    artistId: 'artist-1',
    agencyId: null,
    title: 'Wedding shoot',
    description: 'Full day coverage',
    eventDate: new Date('2026-08-01T10:00:00.000Z'),
    eventEndDate: null,
    location: 'Cape Town',
    status: BookingStatus.PENDING,
    totalAmount: 1000,
    platformFee: 150,
    artistPayout: 850,
    paymentStatus: PaymentStatus.UNPAID,
    notes: null,
    cancelledAt: null,
    cancelReason: null,
    verificationCodeCiphertext: null,
    verificationCodeSentAt: null,
    verificationCodeExpiresAt: null,
    verificationStatus: BookingVerificationStatus.NOT_REQUIRED,
    verificationAttempts: 0,
    verificationEnteredAt: null,
    verificationEnteredByUserId: null,
    verificationOverrideByUserId: null,
    verificationOverrideReason: null,
    jobStartedAt: null,
    jobCompletedAt: null,
    clientApprovedAt: null,
    disputeOpenedAt: null,
    disputeWindowEndsAt: null,
    disputeWindowDays: 3,
    payoutStatus: PayoutStatus.NOT_READY,
    payoutPendingAt: null,
    estimatedPayoutReleaseAt: null,
    payoutReleasedAt: null,
    payoutHoldReason: null,
    payoutDelayDaysSnapshot: null,
    payoutOverrideByUserId: null,
    payoutOverrideReason: null,
    normalCommissionRate: 15,
    appliedCommissionRate: 15,
    onboardingExtraCutAmount: 0,
    createdAt: NOW,
    updatedAt: NOW,
    client: { id: 'client-1', fullName: 'Client One', avatarUrl: null },
    artist: {
      id: 'artist-1',
      userId: 'artist-user-1',
      slug: 'artist-one',
      displayName: 'Artist One',
      location: 'Cape Town',
      hourlyRate: 100,
      isAvailable: true,
      normalCommissionRate: 15,
      temporaryFirstBookingCommissionRate: 25,
      onboardingFeeModel: OnboardingFeeModel.UPFRONT,
      firstBookingOnboardingDeductionApplied: false,
      user: { avatarUrl: null },
    },
    agency: null,
    review: null,
    statusHistory: [],
    auditEvents: [],
    ...overrides,
  };
}

function makeActorUser(overrides: Record<string, any> = {}) {
  return {
    id: 'client-1',
    fullName: 'Client One',
    role: UserRole.CLIENT,
    artistProfile: null,
    ownedAgency: null,
    ...overrides,
  };
}

describe('BookingsService', () => {
  let prisma: any;
  let notificationsService: any;
  let artistTierService: any;
  let platformConfigService: any;
  let service: BookingsService;

  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(NOW);

    prisma = {
      user: { findUnique: jest.fn() },
      booking: {
        findFirst: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      artist: {
        findUnique: jest.fn(),
        updateMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
      bookingStatusHistory: { create: jest.fn().mockResolvedValue({}) },
      bookingAuditEvent: { create: jest.fn().mockResolvedValue({}) },
      // The mocked tx client is the same object as `prisma` itself: every
      // model method call inside $transaction(cb) is recorded on the same
      // jest.fn()s, which is enough to assert what happened without
      // simulating real transactional isolation.
      $transaction: jest.fn((cb: (tx: any) => unknown) => cb(prisma)),
    };

    notificationsService = {
      createMany: jest.fn((_db: unknown, inputs: any[]) =>
        Promise.resolve(
          inputs.map((input, index) => ({
            id: `notif-${index}`,
            userId: input.userId,
            type: input.type,
            title: input.title,
            body: input.body,
            isRead: false,
            metadata: input.metadata ?? null,
            createdAt: NOW,
          })),
        ),
      ),
      emitMany: jest.fn(),
    };

    artistTierService = {
      refreshArtistTier: jest.fn(() =>
        Promise.resolve({
          currentTier: { benefits: { payoutDelayDays: 7 } },
        }),
      ),
    };

    platformConfigService = {
      getSettings: jest.fn(() =>
        Promise.resolve({
          maxPrelaunchPoolSize: 500,
          liveArtistSlotLimit: 500,
          onboardingFeeModel: OnboardingFeeModel.UPFRONT,
          normalCommissionRate: 15,
          temporaryFirstBookingCommissionRate: 25,
          disputeWindowDays: 3,
          bookingStartCodeLength: 6,
          startCodeActivationHours: 24,
          clientApprovalGraceHours: 48,
        }),
      ),
    };

    service = new BookingsService(
      prisma,
      notificationsService,
      artistTierService,
      platformConfigService,
    );
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  // ── create() ──────────────────────────────────────────────────────────

  describe('create', () => {
    const dto = {
      artistId: 'artist-1',
      title: 'Wedding shoot',
      description: 'Full day coverage',
      eventDate: '2026-08-01T10:00:00.000Z',
      location: 'Cape Town',
    };

    function mockLiveArtist(overrides: Record<string, any> = {}) {
      prisma.artist.findUnique.mockResolvedValue({
        id: 'artist-1',
        userId: 'artist-user-1',
        displayName: 'Artist One',
        hourlyRate: 100,
        isAvailable: true,
        isLive: true,
        normalCommissionRate: 15,
        ...overrides,
      });
    }

    it('rejects non-client actors', async () => {
      prisma.user.findUnique.mockResolvedValue(
        makeActorUser({ role: UserRole.ARTIST }),
      );

      await expect(service.create('client-1', dto as any)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('throws NotFoundException when the artist does not exist', async () => {
      prisma.user.findUnique.mockResolvedValue(makeActorUser());
      prisma.artist.findUnique.mockResolvedValue(null);

      await expect(service.create('client-1', dto as any)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('rejects booking an artist who is not live', async () => {
      prisma.user.findUnique.mockResolvedValue(makeActorUser());
      mockLiveArtist({ isLive: false });

      await expect(service.create('client-1', dto as any)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('rejects booking your own artist profile', async () => {
      prisma.user.findUnique.mockResolvedValue(makeActorUser());
      mockLiveArtist({ userId: 'client-1' });

      await expect(service.create('client-1', dto as any)).rejects.toThrow(
        'You cannot book your own artist profile',
      );
    });

    it('rejects an eventDate in the past', async () => {
      prisma.user.findUnique.mockResolvedValue(makeActorUser());
      mockLiveArtist();

      await expect(
        service.create('client-1', {
          ...dto,
          eventDate: '2020-01-01T00:00:00.000Z',
        } as any),
      ).rejects.toThrow('eventDate must be in the future');
    });

    it('rejects an eventEndDate before eventDate', async () => {
      prisma.user.findUnique.mockResolvedValue(makeActorUser());
      mockLiveArtist();

      await expect(
        service.create('client-1', {
          ...dto,
          eventEndDate: '2026-08-01T09:00:00.000Z',
        } as any),
      ).rejects.toThrow('eventEndDate must be after eventDate');
    });

    it('creates a booking with commission math applied, notifies the artist, and wraps the writes in a transaction', async () => {
      prisma.user.findUnique.mockResolvedValue(makeActorUser());
      mockLiveArtist();
      prisma.booking.findFirst.mockResolvedValue(makeBooking());

      const result = await service.create('client-1', dto as any);

      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
      expect(prisma.booking.create).toHaveBeenCalledTimes(1);
      const createArgs = prisma.booking.create.mock.calls[0][0].data;
      // 1hr default duration (no eventEndDate) at hourlyRate 100, 15% commission
      expect(createArgs.totalAmount).toBe(100);
      expect(createArgs.platformFee).toBe(15);
      expect(createArgs.artistPayout).toBe(85);
      expect(createArgs.status).toBe(BookingStatus.PENDING);

      expect(prisma.bookingStatusHistory.create).toHaveBeenCalledTimes(1);
      expect(prisma.bookingAuditEvent.create).toHaveBeenCalledTimes(1);
      expect(notificationsService.createMany).toHaveBeenCalledTimes(1);
      expect(notificationsService.emitMany).toHaveBeenCalledTimes(1);
      expect(result.data.id).toBe('bk-1');
    });

    it('creates no notification when the artist profile has no linked user', async () => {
      prisma.user.findUnique.mockResolvedValue(makeActorUser());
      mockLiveArtist({ userId: null });
      prisma.booking.findFirst.mockResolvedValue(makeBooking());

      await service.create('client-1', dto as any);

      expect(notificationsService.createMany).not.toHaveBeenCalled();
      expect(notificationsService.emitMany).toHaveBeenCalledWith([]);
    });

    it('computes duration-based pricing from eventDate/eventEndDate', async () => {
      prisma.user.findUnique.mockResolvedValue(makeActorUser());
      mockLiveArtist();
      prisma.booking.findFirst.mockResolvedValue(makeBooking());

      await service.create('client-1', {
        ...dto,
        eventEndDate: '2026-08-01T14:00:00.000Z', // 4 hours
      } as any);

      const createArgs = prisma.booking.create.mock.calls[0][0].data;
      expect(createArgs.totalAmount).toBe(400);
      expect(createArgs.platformFee).toBe(60);
      expect(createArgs.artistPayout).toBe(340);
    });
  });

  // ── updateStatus: confirm ────────────────────────────────────────────

  describe('updateStatus - confirm', () => {
    it('artist confirms a pending booking, generating a start code', async () => {
      prisma.user.findUnique.mockResolvedValue(
        makeActorUser({
          id: 'artist-user-1',
          role: UserRole.ARTIST,
          artistProfile: { id: 'artist-1' },
        }),
      );
      const booking = makeBooking({ status: BookingStatus.PENDING });
      prisma.booking.findFirst.mockResolvedValue(booking);

      await service.updateStatus('artist-user-1', 'bk-1', {
        action: 'confirm',
      } as any);

      expect(prisma.booking.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'bk-1', status: BookingStatus.PENDING },
          data: expect.objectContaining({
            status: BookingStatus.BOOKED,
            verificationStatus: BookingVerificationStatus.PENDING,
          }),
        }),
      );
      const updateData = prisma.booking.updateMany.mock.calls[0][0].data;
      expect(typeof updateData.verificationCodeCiphertext).toBe('string');
    });

    it('rejects confirm from a non-participant', async () => {
      prisma.user.findUnique.mockResolvedValue(
        makeActorUser({ id: 'stranger', role: UserRole.CLIENT }),
      );
      prisma.booking.findFirst.mockResolvedValue(
        makeBooking({ status: BookingStatus.PENDING }),
      );

      await expect(
        service.updateStatus('stranger', 'bk-1', {
          action: 'confirm',
        } as any),
      ).rejects.toThrow(ForbiddenException);
    });

    it('rejects confirm on a booking that is not pending', async () => {
      prisma.user.findUnique.mockResolvedValue(
        makeActorUser({
          id: 'artist-user-1',
          role: UserRole.ARTIST,
          artistProfile: { id: 'artist-1' },
        }),
      );
      prisma.booking.findFirst.mockResolvedValue(
        makeBooking({ status: BookingStatus.BOOKED }),
      );

      await expect(
        service.updateStatus('artist-user-1', 'bk-1', {
          action: 'confirm',
        } as any),
      ).rejects.toThrow('Only pending bookings can be confirmed');
    });
  });

  // ── updateStatus: cancel ─────────────────────────────────────────────

  describe('updateStatus - cancel', () => {
    it('client cancels a pending, unpaid booking', async () => {
      prisma.user.findUnique.mockResolvedValue(makeActorUser());
      prisma.booking.findFirst.mockResolvedValue(
        makeBooking({
          status: BookingStatus.PENDING,
          paymentStatus: PaymentStatus.UNPAID,
        }),
      );

      await service.updateStatus('client-1', 'bk-1', {
        action: 'cancel',
        reason: 'change of plans',
      } as any);

      expect(prisma.booking.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: BookingStatus.CANCELLED }),
        }),
      );
    });

    it('blocks cancellation once a booking has been paid', async () => {
      prisma.user.findUnique.mockResolvedValue(makeActorUser());
      prisma.booking.findFirst.mockResolvedValue(
        makeBooking({
          status: BookingStatus.CONFIRMED,
          paymentStatus: PaymentStatus.PAID,
        }),
      );

      await expect(
        service.updateStatus('client-1', 'bk-1', {
          action: 'cancel',
        } as any),
      ).rejects.toThrow('Paid bookings must be handled through support review');
    });

    it('blocks cancellation once work is already in progress', async () => {
      prisma.user.findUnique.mockResolvedValue(makeActorUser());
      prisma.booking.findFirst.mockResolvedValue(
        makeBooking({ status: BookingStatus.IN_PROGRESS }),
      );

      await expect(
        service.updateStatus('client-1', 'bk-1', {
          action: 'cancel',
        } as any),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ── updateStatus: complete / approve_completion ──────────────────────

  describe('updateStatus - complete and approve_completion', () => {
    it('artist completes an in-progress, verified booking', async () => {
      prisma.user.findUnique.mockResolvedValue(
        makeActorUser({
          id: 'artist-user-1',
          role: UserRole.ARTIST,
          artistProfile: { id: 'artist-1' },
        }),
      );
      prisma.booking.findFirst.mockResolvedValue(
        makeBooking({
          status: BookingStatus.IN_PROGRESS,
          verificationStatus: BookingVerificationStatus.VERIFIED,
        }),
      );

      await service.updateStatus('artist-user-1', 'bk-1', {
        action: 'complete',
      } as any);

      expect(prisma.booking.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: BookingStatus.AWAITING_CLIENT_APPROVAL,
          }),
        }),
      );
    });

    it('rejects completion when the booking was never verified', async () => {
      prisma.user.findUnique.mockResolvedValue(
        makeActorUser({
          id: 'artist-user-1',
          role: UserRole.ARTIST,
          artistProfile: { id: 'artist-1' },
        }),
      );
      prisma.booking.findFirst.mockResolvedValue(
        makeBooking({
          status: BookingStatus.IN_PROGRESS,
          verificationStatus: BookingVerificationStatus.NOT_REQUIRED,
        }),
      );

      await expect(
        service.updateStatus('artist-user-1', 'bk-1', {
          action: 'complete',
        } as any),
      ).rejects.toThrow(
        'This booking was not properly verified before starting',
      );
    });

    it('client approves completion and sets the dispute window from platform settings', async () => {
      prisma.user.findUnique.mockResolvedValue(makeActorUser());
      prisma.booking.findFirst.mockResolvedValue(
        makeBooking({ status: BookingStatus.AWAITING_CLIENT_APPROVAL }),
      );

      await service.updateStatus('client-1', 'bk-1', {
        action: 'approve_completion',
      } as any);

      const updateData = prisma.booking.updateMany.mock.calls[0][0].data;
      expect(updateData.status).toBe(BookingStatus.COMPLETED);
      expect(updateData.disputeWindowDays).toBe(3);
      expect(updateData.disputeWindowEndsAt.getTime()).toBe(
        NOW.getTime() + 3 * 24 * 60 * 60 * 1000,
      );
    });

    it('rejects approval from someone other than the client or an admin', async () => {
      prisma.user.findUnique.mockResolvedValue(
        makeActorUser({
          id: 'artist-user-1',
          role: UserRole.ARTIST,
          artistProfile: { id: 'artist-1' },
        }),
      );
      prisma.booking.findFirst.mockResolvedValue(
        makeBooking({ status: BookingStatus.AWAITING_CLIENT_APPROVAL }),
      );

      await expect(
        service.updateStatus('artist-user-1', 'bk-1', {
          action: 'approve_completion',
        } as any),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  // ── updateStatus: dispute ────────────────────────────────────────────

  describe('updateStatus - dispute', () => {
    it('a participant opens a dispute, holding the payout', async () => {
      prisma.user.findUnique.mockResolvedValue(makeActorUser());
      prisma.booking.findFirst.mockResolvedValue(
        makeBooking({ status: BookingStatus.IN_PROGRESS }),
      );

      await service.updateStatus('client-1', 'bk-1', {
        action: 'dispute',
        reason: 'no-show',
      } as any);

      const updateData = prisma.booking.updateMany.mock.calls[0][0].data;
      expect(updateData.status).toBe(BookingStatus.DISPUTED);
      expect(updateData.payoutStatus).toBe(PayoutStatus.ON_HOLD);
    });

    it('rejects disputing an already-disputed booking', async () => {
      prisma.user.findUnique.mockResolvedValue(makeActorUser());
      prisma.booking.findFirst.mockResolvedValue(
        makeBooking({ status: BookingStatus.DISPUTED }),
      );

      await expect(
        service.updateStatus('client-1', 'bk-1', {
          action: 'dispute',
        } as any),
      ).rejects.toThrow('Booking is already disputed');
    });

    it('blocks a non-admin from disputing after the dispute window has closed', async () => {
      prisma.user.findUnique.mockResolvedValue(makeActorUser());
      prisma.booking.findFirst.mockResolvedValue(
        makeBooking({
          status: BookingStatus.COMPLETED,
          disputeWindowEndsAt: new Date(NOW.getTime() - 1000),
        }),
      );

      await expect(
        service.updateStatus('client-1', 'bk-1', {
          action: 'dispute',
        } as any),
      ).rejects.toThrow(
        'The standard dispute window has expired. Please escalate through support for manual review.',
      );
    });

    it('allows an admin to dispute after the window has closed', async () => {
      prisma.user.findUnique.mockResolvedValue(
        makeActorUser({ id: 'admin-1', role: UserRole.ADMIN }),
      );
      prisma.booking.findFirst.mockResolvedValue(
        makeBooking({
          status: BookingStatus.COMPLETED,
          disputeWindowEndsAt: new Date(NOW.getTime() - 1000),
        }),
      );

      await service.updateStatus('admin-1', 'bk-1', {
        action: 'dispute',
      } as any);

      expect(prisma.booking.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: BookingStatus.DISPUTED }),
        }),
      );
    });
  });

  // ── Optimistic concurrency: status already changed underneath us ────

  describe('concurrent status change', () => {
    // AUDIT-FLAG: when updateMany's optimistic-lock WHERE (id + expected
    // current status) matches zero rows - e.g. two requests race on the
    // same booking - applyStatusChange silently no-ops: no history row, no
    // audit event, no notification, no error. updateStatus() then re-reads
    // and returns whatever the *current* state is with a 200 response, so
    // the caller has no way to tell their action didn't apply. This test
    // pins that current behavior; flagged in the final report as worth a
    // human decision (surface a 409, or is silent-no-op intentional here).
    it('silently no-ops without creating history, audit, or notification records', async () => {
      prisma.user.findUnique.mockResolvedValue(makeActorUser());
      prisma.booking.findFirst.mockResolvedValue(
        makeBooking({ status: BookingStatus.PENDING }),
      );
      prisma.booking.updateMany.mockResolvedValue({ count: 0 });

      await service.updateStatus('client-1', 'bk-1', {
        action: 'cancel',
      } as any);

      expect(prisma.bookingStatusHistory.create).not.toHaveBeenCalled();
      expect(prisma.bookingAuditEvent.create).not.toHaveBeenCalled();
      expect(notificationsService.createMany).not.toHaveBeenCalled();
      expect(notificationsService.emitMany).toHaveBeenCalledWith([]);
    });
  });

  // ── verifyStartCode ───────────────────────────────────────────────────

  describe('verifyStartCode', () => {
    function bookingAwaitingCode(code: string): any {
      const ciphertext = service.encryptVerificationCode(code);
      return makeBooking({
        status: BookingStatus.AWAITING_START_CODE,
        verificationCodeCiphertext: ciphertext,
        verificationCodeExpiresAt: new Date(NOW.getTime() + 60 * 60 * 1000),
      });
    }

    it('accepts the correct code and moves the booking to IN_PROGRESS', async () => {
      prisma.user.findUnique.mockResolvedValue(
        makeActorUser({
          id: 'artist-user-1',
          role: UserRole.ARTIST,
          artistProfile: { id: 'artist-1' },
        }),
      );
      prisma.booking.findFirst.mockResolvedValue(bookingAwaitingCode('123456'));

      await service.verifyStartCode('artist-user-1', 'bk-1', '123456');

      const updateData = prisma.booking.updateMany.mock.calls[0][0].data;
      expect(updateData.status).toBe(BookingStatus.IN_PROGRESS);
      expect(updateData.verificationStatus).toBe(
        BookingVerificationStatus.VERIFIED,
      );
    });

    it('rejects an incorrect code, records the failed attempt, and does not change status', async () => {
      prisma.user.findUnique.mockResolvedValue(
        makeActorUser({
          id: 'artist-user-1',
          role: UserRole.ARTIST,
          artistProfile: { id: 'artist-1' },
        }),
      );
      prisma.booking.findFirst.mockResolvedValue(bookingAwaitingCode('123456'));

      await expect(
        service.verifyStartCode('artist-user-1', 'bk-1', '000000'),
      ).rejects.toThrow('The verification code is incorrect');

      expect(prisma.booking.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            verificationAttempts: { increment: 1 },
            verificationStatus: BookingVerificationStatus.FAILED,
          }),
        }),
      );
      // A failed code attempt must never advance the booking status.
      expect(prisma.booking.updateMany).not.toHaveBeenCalled();
    });

    it('rejects a non-participant, non-admin caller', async () => {
      prisma.user.findUnique.mockResolvedValue(
        makeActorUser({ id: 'stranger', role: UserRole.CLIENT }),
      );
      prisma.booking.findFirst.mockResolvedValue(bookingAwaitingCode('123456'));

      await expect(
        service.verifyStartCode('stranger', 'bk-1', '123456'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('rejects an expired code', async () => {
      prisma.user.findUnique.mockResolvedValue(
        makeActorUser({
          id: 'artist-user-1',
          role: UserRole.ARTIST,
          artistProfile: { id: 'artist-1' },
        }),
      );
      const booking = bookingAwaitingCode('123456');
      booking.verificationCodeExpiresAt = new Date(NOW.getTime() - 1000);
      prisma.booking.findFirst.mockResolvedValue(booking);

      await expect(
        service.verifyStartCode('artist-user-1', 'bk-1', '123456'),
      ).rejects.toThrow(
        'The verification code has expired and now requires support review',
      );
    });

    it('rejects verification when the booking is not awaiting a start code', async () => {
      prisma.user.findUnique.mockResolvedValue(
        makeActorUser({
          id: 'artist-user-1',
          role: UserRole.ARTIST,
          artistProfile: { id: 'artist-1' },
        }),
      );
      prisma.booking.findFirst.mockResolvedValue(
        makeBooking({ status: BookingStatus.PENDING }),
      );

      await expect(
        service.verifyStartCode('artist-user-1', 'bk-1', '123456'),
      ).rejects.toThrow('This booking is not waiting for a start code');
    });
  });

  // ── applyAdminOverride ────────────────────────────────────────────────

  describe('applyAdminOverride', () => {
    it('re-checks admin role at the service layer, independent of the controller guard', async () => {
      prisma.user.findUnique.mockResolvedValue(
        makeActorUser({ id: 'client-1', role: UserRole.CLIENT }),
      );

      await expect(
        service.applyAdminOverride('client-1', 'bk-1', {
          action: 'hold_payout',
        }),
      ).rejects.toThrow('Only admins can apply booking overrides');
      // Rejected before ever loading the booking.
      expect(prisma.booking.findFirst).not.toHaveBeenCalled();
    });

    it('verify_without_code manually verifies a booking awaiting its start code', async () => {
      prisma.user.findUnique.mockResolvedValue(
        makeActorUser({ id: 'admin-1', role: UserRole.ADMIN }),
      );
      prisma.booking.findFirst.mockResolvedValue(
        makeBooking({ status: BookingStatus.AWAITING_START_CODE }),
      );

      await service.applyAdminOverride('admin-1', 'bk-1', {
        action: 'verify_without_code',
        reason: 'client confirmed by phone',
      });

      const updateData = prisma.booking.updateMany.mock.calls[0][0].data;
      expect(updateData.status).toBe(BookingStatus.IN_PROGRESS);
      expect(updateData.verificationStatus).toBe(
        BookingVerificationStatus.MANUAL_OVERRIDE,
      );
    });

    it('verify_without_code rejects bookings not waiting on a start code', async () => {
      prisma.user.findUnique.mockResolvedValue(
        makeActorUser({ id: 'admin-1', role: UserRole.ADMIN }),
      );
      prisma.booking.findFirst.mockResolvedValue(
        makeBooking({ status: BookingStatus.COMPLETED }),
      );

      await expect(
        service.applyAdminOverride('admin-1', 'bk-1', {
          action: 'verify_without_code',
        }),
      ).rejects.toThrow('Only booked jobs can be manually verified');
    });

    it('hold_payout puts the payout on hold with the given reason, outside the status-history transaction path', async () => {
      prisma.user.findUnique.mockResolvedValue(
        makeActorUser({ id: 'admin-1', role: UserRole.ADMIN }),
      );
      prisma.booking.findFirst.mockResolvedValue(
        makeBooking({ status: BookingStatus.PAYOUT_PENDING }),
      );

      await service.applyAdminOverride('admin-1', 'bk-1', {
        action: 'hold_payout',
        reason: 'suspected fraud',
      });

      expect(prisma.booking.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            payoutStatus: PayoutStatus.ON_HOLD,
            payoutHoldReason: 'suspected fraud',
            payoutOverrideByUserId: 'admin-1',
          }),
        }),
      );
      expect(prisma.bookingAuditEvent.create).toHaveBeenCalledTimes(1);
      // hold_payout does not go through applyStatusChange - no status-history row.
      expect(prisma.bookingStatusHistory.create).not.toHaveBeenCalled();
    });

    it('release_payout releases a pending payout and notifies recipients', async () => {
      prisma.user.findUnique.mockResolvedValue(
        makeActorUser({ id: 'admin-1', role: UserRole.ADMIN }),
      );
      prisma.booking.findFirst.mockResolvedValue(
        makeBooking({
          status: BookingStatus.PAYOUT_PENDING,
          payoutStatus: PayoutStatus.PENDING,
        }),
      );

      await service.applyAdminOverride('admin-1', 'bk-1', {
        action: 'release_payout',
        reason: 'manual release',
      });

      expect(prisma.booking.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: BookingStatus.PAYOUT_RELEASED,
            payoutStatus: PayoutStatus.RELEASED,
          }),
        }),
      );
      expect(notificationsService.createMany).toHaveBeenCalledTimes(1);
      expect(notificationsService.emitMany).toHaveBeenCalledTimes(1);
      expect(artistTierService.refreshArtistTier).toHaveBeenCalledWith(
        'artist-1',
      );
    });

    it('resolve_dispute completes a disputed booking and flags the payout for manual review', async () => {
      prisma.user.findUnique.mockResolvedValue(
        makeActorUser({ id: 'admin-1', role: UserRole.ADMIN }),
      );
      prisma.booking.findFirst.mockResolvedValue(
        makeBooking({ status: BookingStatus.DISPUTED }),
      );

      await service.applyAdminOverride('admin-1', 'bk-1', {
        action: 'resolve_dispute',
        reason: 'refund issued outside platform',
      });

      const updateData = prisma.booking.updateMany.mock.calls[0][0].data;
      expect(updateData.status).toBe(BookingStatus.COMPLETED);
      expect(updateData.payoutStatus).toBe(PayoutStatus.MANUAL_REVIEW);
    });

    it('resolve_dispute rejects bookings that are not disputed', async () => {
      prisma.user.findUnique.mockResolvedValue(
        makeActorUser({ id: 'admin-1', role: UserRole.ADMIN }),
      );
      prisma.booking.findFirst.mockResolvedValue(
        makeBooking({ status: BookingStatus.COMPLETED }),
      );

      await expect(
        service.applyAdminOverride('admin-1', 'bk-1', {
          action: 'resolve_dispute',
        }),
      ).rejects.toThrow('Only disputed bookings can be resolved');
    });
  });

  // ── Automatic status sync: dispute window elapsing into payout-pending ─

  describe('automatic sync on findOne', () => {
    it('applies the temporary first-booking commission rate when moving a verified, completed booking into payout-pending', async () => {
      prisma.user.findUnique.mockResolvedValue(makeActorUser());
      const settledBooking = makeBooking({
        status: BookingStatus.COMPLETED,
        verificationStatus: BookingVerificationStatus.VERIFIED,
        disputeWindowEndsAt: new Date(NOW.getTime() - 1000),
        totalAmount: 1000,
        artist: {
          id: 'artist-1',
          userId: 'artist-user-1',
          slug: 'artist-one',
          displayName: 'Artist One',
          location: 'Cape Town',
          hourlyRate: 100,
          isAvailable: true,
          normalCommissionRate: 15,
          temporaryFirstBookingCommissionRate: 25,
          onboardingFeeModel: OnboardingFeeModel.FIRST_BOOKING_DEDUCTION,
          firstBookingOnboardingDeductionApplied: false,
          user: { avatarUrl: null },
        },
      });
      // First read (in findOne) returns the settled booking so the sync
      // fires; second read (after the sync mutates it) returns the
      // post-sync state.
      prisma.booking.findFirst
        .mockResolvedValueOnce(settledBooking)
        .mockResolvedValueOnce(
          makeBooking({ status: BookingStatus.PAYOUT_PENDING }),
        );
      prisma.artist.updateMany.mockResolvedValue({ count: 1 });

      await service.findOne('client-1', 'bk-1');

      expect(prisma.artist.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: 'artist-1',
            firstBookingOnboardingDeductionApplied: false,
          },
          data: expect.objectContaining({
            firstBookingOnboardingDeductionApplied: true,
          }),
        }),
      );
      const updateData = prisma.booking.updateMany.mock.calls[0][0].data;
      expect(updateData.appliedCommissionRate).toBe('25.00');
      // platformFee = 1000 * 25% = 250, artistPayout = 750
      expect(updateData.platformFee).toBe('250.00');
      expect(updateData.artistPayout).toBe('750.00');
      expect(updateData.onboardingExtraCutAmount).toBe('100.00');
    });

    it('routes an unverified completed booking to manual payout review instead of releasing it', async () => {
      prisma.user.findUnique.mockResolvedValue(makeActorUser());
      const unverifiedBooking = makeBooking({
        status: BookingStatus.COMPLETED,
        verificationStatus: BookingVerificationStatus.NOT_REQUIRED,
        disputeWindowEndsAt: new Date(NOW.getTime() - 1000),
      });
      prisma.booking.findFirst
        .mockResolvedValueOnce(unverifiedBooking)
        .mockResolvedValueOnce(
          makeBooking({ status: BookingStatus.COMPLETED }),
        );

      await service.findOne('client-1', 'bk-1');

      expect(prisma.booking.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            payoutStatus: PayoutStatus.MANUAL_REVIEW,
          }),
        }),
      );
      // Never reaches the payout-pending transaction path.
      expect(prisma.booking.updateMany).not.toHaveBeenCalled();
    });
  });
});
