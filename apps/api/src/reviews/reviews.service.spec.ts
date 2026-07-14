import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, NotificationType } from '@prisma/client';
import { ReviewsService } from './reviews.service';

const NOW = new Date('2026-07-14T12:00:00.000Z');

function makeBookingForReview(overrides: Record<string, any> = {}) {
  return {
    id: 'bk-1',
    clientId: 'client-1',
    artistId: 'artist-1',
    status: BookingStatus.COMPLETED,
    title: 'Wedding shoot',
    eventDate: NOW,
    review: null,
    artist: {
      id: 'artist-1',
      slug: 'artist-one',
      displayName: 'Artist One',
      userId: 'artist-user-1',
    },
    ...overrides,
  };
}

function makeReviewRecord(overrides: Record<string, any> = {}) {
  return {
    id: 'review-1',
    bookingId: 'bk-1',
    rating: 5,
    comment: 'Great work',
    isPublic: true,
    createdAt: NOW,
    updatedAt: NOW,
    booking: { title: 'Wedding shoot', eventDate: NOW },
    reviewer: { id: 'client-1', fullName: 'Client One', avatarUrl: null },
    artist: { id: 'artist-1', slug: 'artist-one', displayName: 'Artist One' },
    ...overrides,
  };
}

describe('ReviewsService', () => {
  let prisma: any;
  let notificationsService: any;
  let service: ReviewsService;

  beforeEach(() => {
    prisma = {
      booking: { findUnique: jest.fn() },
      review: {
        create: jest.fn(),
        aggregate: jest.fn().mockResolvedValue({
          _avg: { rating: 4.5 },
          _count: { id: 3 },
        }),
        count: jest.fn(),
        findMany: jest.fn(),
      },
      artist: { update: jest.fn().mockResolvedValue({}) },
      user: { findUnique: jest.fn() },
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

    service = new ReviewsService(prisma, notificationsService);
  });

  describe('create', () => {
    const dto = { bookingId: 'bk-1', rating: 5, comment: 'Great work' };

    it('throws NotFoundException when the booking does not exist', async () => {
      prisma.booking.findUnique.mockResolvedValue(null);

      await expect(service.create('client-1', dto as any)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('rejects a reviewer who is not the booking client', async () => {
      prisma.booking.findUnique.mockResolvedValue(makeBookingForReview());

      await expect(service.create('someone-else', dto as any)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('rejects reviewing a booking that is not completed', async () => {
      prisma.booking.findUnique.mockResolvedValue(
        makeBookingForReview({ status: BookingStatus.IN_PROGRESS }),
      );

      await expect(service.create('client-1', dto as any)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('rejects a second review for the same booking', async () => {
      prisma.booking.findUnique.mockResolvedValue(
        makeBookingForReview({ review: { id: 'existing-review' } }),
      );

      await expect(service.create('client-1', dto as any)).rejects.toThrow(
        ConflictException,
      );
    });

    it('creates the review, recomputes the artist rating aggregate, and notifies the artist inside one transaction', async () => {
      prisma.booking.findUnique.mockResolvedValue(makeBookingForReview());
      prisma.review.create.mockResolvedValue(makeReviewRecord());

      const result = await service.create('client-1', dto as any);

      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
      expect(prisma.review.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            bookingId: 'bk-1',
            reviewerId: 'client-1',
            artistId: 'artist-1',
            rating: 5,
          }),
        }),
      );
      expect(prisma.review.aggregate).toHaveBeenCalledWith(
        expect.objectContaining({ where: { artistId: 'artist-1' } }),
      );
      expect(prisma.artist.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'artist-1' },
          data: expect.objectContaining({
            averageRating: 4.5,
            totalReviews: 3,
            rating: '4.5',
          }),
        }),
      );
      expect(notificationsService.createMany).toHaveBeenCalledWith(prisma, [
        expect.objectContaining({
          userId: 'artist-user-1',
          type: NotificationType.REVIEW_RECEIVED,
        }),
      ]);
      expect(notificationsService.emitMany).toHaveBeenCalledTimes(1);
      expect(result.data.id).toBe('review-1');
    });

    it('skips the notification when the artist profile has no linked user', async () => {
      prisma.booking.findUnique.mockResolvedValue(
        makeBookingForReview({
          artist: {
            id: 'artist-1',
            slug: 'artist-one',
            displayName: 'Artist One',
            userId: null,
          },
        }),
      );
      prisma.review.create.mockResolvedValue(makeReviewRecord());

      await service.create('client-1', dto as any);

      expect(notificationsService.createMany).not.toHaveBeenCalled();
      expect(notificationsService.emitMany).toHaveBeenCalledWith([]);
    });
  });
});
