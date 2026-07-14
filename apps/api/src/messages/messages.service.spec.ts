import { ForbiddenException, NotFoundException } from '@nestjs/common';
import {
  ConversationKind,
  MessageType,
  NotificationType,
  SupportThreadStatus,
  UserRole,
} from '@prisma/client';
import { MessagesService } from './messages.service';

const NOW = new Date('2026-07-14T12:00:00.000Z');

function makeConversationSummary(overrides: Record<string, any> = {}) {
  return {
    id: 'conv-1',
    bookingId: null,
    participantIds: ['client-1', 'artist-user-1'],
    kind: ConversationKind.DIRECT,
    subject: null,
    supportCategory: null,
    supportStatus: null,
    supportTicketNumber: null,
    assignedAdminUserId: null,
    resolvedAt: null,
    lastMessageAt: NOW,
    createdAt: NOW,
    booking: null,
    messages: [],
    ...overrides,
  };
}

function makeConversationAccess(overrides: Record<string, any> = {}) {
  return {
    id: 'conv-1',
    bookingId: null,
    participantIds: ['client-1', 'artist-user-1'],
    kind: ConversationKind.DIRECT,
    supportStatus: null,
    assignedAdminUserId: null,
    lastMessageAt: NOW,
    ...overrides,
  };
}

function makeMessageRecord(overrides: Record<string, any> = {}) {
  return {
    id: 'msg-1',
    conversationId: 'conv-1',
    senderId: 'client-1',
    type: MessageType.TEXT,
    content: 'hello',
    fileUrl: null,
    isRead: false,
    createdAt: NOW,
    sender: {
      id: 'client-1',
      fullName: 'Client One',
      avatarUrl: null,
      role: UserRole.CLIENT,
    },
    ...overrides,
  };
}

function makeOnboardedUser(overrides: Record<string, any> = {}) {
  return {
    id: 'client-1',
    role: UserRole.CLIENT,
    isActive: true,
    onboardingCompletedAt: NOW,
    artistProfile: null,
    ownedAgency: null,
    ...overrides,
  };
}

describe('MessagesService', () => {
  let prisma: any;
  let notificationsService: any;
  let messagesGateway: any;
  let platformConfigService: any;
  let service: MessagesService;
  let userMap: Map<string, any>;

  function registerUser(id: string, overrides: Record<string, any> = {}) {
    userMap.set(id, makeOnboardedUser({ id, ...overrides }));
  }

  beforeEach(() => {
    userMap = new Map();
    registerUser('client-1');

    prisma = {
      user: {
        findUnique: jest.fn(({ where }: any) =>
          Promise.resolve(userMap.get(where.id) ?? null),
        ),
        findMany: jest.fn().mockResolvedValue([]),
      },
      booking: { findUnique: jest.fn(), findFirst: jest.fn() },
      artist: { findUnique: jest.fn() },
      conversation: {
        findFirst: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
      },
      message: {
        create: jest.fn(({ data }: any) =>
          Promise.resolve(
            makeMessageRecord({
              content: data.content,
              senderId: data.senderId,
              type: data.type,
              fileUrl: data.fileUrl ?? null,
            }),
          ),
        ),
        findMany: jest.fn(),
        updateMany: jest.fn().mockResolvedValue({ count: 0 }),
        groupBy: jest.fn().mockResolvedValue([]),
      },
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

    messagesGateway = {
      joinConversationForUsers: jest.fn(),
      emitConversationUpdated: jest.fn(),
      emitMessage: jest.fn(),
      emitNotification: jest.fn(),
    };

    platformConfigService = {
      formatSupportTicketNumber: jest.fn(() => Promise.resolve('SUP-00001')),
      getSettings: jest.fn(),
    };

    service = new MessagesService(
      prisma,
      notificationsService,
      messagesGateway,
      platformConfigService,
    );
  });

  function mockSummaryLookup(record: Record<string, any>) {
    prisma.conversation.findMany.mockResolvedValue([record]);
    prisma.user.findMany.mockResolvedValue(
      record.participantIds.map((id: string) => ({
        id,
        fullName: id,
        avatarUrl: null,
        role: UserRole.CLIENT,
      })),
    );
    prisma.message.groupBy.mockResolvedValue([]);
  }

  // ── createConversation (booking-based) ───────────────────────────────

  describe('createConversation - booking', () => {
    it('requires either a bookingId or a participantId', async () => {
      await expect(
        service.createConversation('client-1', {} as any),
      ).rejects.toThrow('bookingId or participantId is required');
    });

    it('rejects a caller who is not a participant on the booking', async () => {
      registerUser('stranger');
      prisma.booking.findUnique.mockResolvedValue({
        id: 'bk-1',
        clientId: 'client-1',
        artist: { userId: 'artist-user-1' },
      });

      await expect(
        service.createConversation('stranger', { bookingId: 'bk-1' } as any),
      ).rejects.toThrow(ForbiddenException);
    });

    it('reuses an existing booking conversation instead of creating a duplicate', async () => {
      prisma.booking.findUnique.mockResolvedValue({
        id: 'bk-1',
        clientId: 'client-1',
        artist: { userId: 'artist-user-1' },
      });
      const existing = makeConversationSummary({
        kind: ConversationKind.BOOKING,
        bookingId: 'bk-1',
      });
      prisma.conversation.findFirst.mockResolvedValue(existing);
      mockSummaryLookup(existing);

      await service.createConversation('client-1', {
        bookingId: 'bk-1',
      } as any);

      expect(prisma.conversation.create).not.toHaveBeenCalled();
      expect(messagesGateway.joinConversationForUsers).toHaveBeenCalledWith(
        ['client-1', 'artist-user-1'],
        'conv-1',
      );
    });

    it('creates a new booking conversation when none exists yet', async () => {
      prisma.booking.findUnique.mockResolvedValue({
        id: 'bk-1',
        clientId: 'client-1',
        artist: { userId: 'artist-user-1' },
      });
      prisma.conversation.findFirst.mockResolvedValue(null);
      const created = makeConversationSummary({
        kind: ConversationKind.BOOKING,
        bookingId: 'bk-1',
      });
      prisma.conversation.create.mockResolvedValue(created);
      mockSummaryLookup(created);

      await service.createConversation('client-1', {
        bookingId: 'bk-1',
      } as any);

      expect(prisma.conversation.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            bookingId: 'bk-1',
            participantIds: ['client-1', 'artist-user-1'],
            kind: ConversationKind.BOOKING,
          }),
        }),
      );
    });

    it('rejects onboarding-incomplete clients before touching the booking', async () => {
      registerUser('client-1', { onboardingCompletedAt: null });

      await expect(
        service.createConversation('client-1', { bookingId: 'bk-1' } as any),
      ).rejects.toThrow(
        'Complete onboarding before starting or replying to non-support conversations.',
      );
      expect(prisma.booking.findUnique).not.toHaveBeenCalled();
    });
  });

  // ── createConversation (direct) ──────────────────────────────────────

  describe('createConversation - direct', () => {
    it('rejects starting a conversation with yourself', async () => {
      await expect(
        service.createConversation('client-1', {
          participantId: 'client-1',
        } as any),
      ).rejects.toThrow('You cannot start a conversation with yourself');
    });

    it('resolves an artist profile id to its linked active user', async () => {
      prisma.artist.findUnique.mockResolvedValue({
        userId: 'artist-user-1',
        user: { id: 'artist-user-1', isActive: true },
      });
      const created = makeConversationSummary();
      // First findMany call looks for a pre-existing direct conversation
      // (none yet); the second is getConversationSummaryForUser's lookup
      // after creation - mockSummaryLookup's base resolves that one.
      prisma.conversation.findMany.mockResolvedValueOnce([]);
      prisma.conversation.create.mockResolvedValue(created);
      mockSummaryLookup(created);

      await service.createConversation('client-1', {
        participantId: 'artist-profile-1',
      } as any);

      expect(prisma.conversation.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            participantIds: expect.arrayContaining([
              'client-1',
              'artist-user-1',
            ]),
            kind: ConversationKind.DIRECT,
          }),
        }),
      );
    });

    it('throws NotFoundException when the participant cannot be resolved to any user', async () => {
      prisma.artist.findUnique.mockResolvedValue(null);

      await expect(
        service.createConversation('client-1', {
          participantId: 'ghost',
        } as any),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ── createSupportConversation ────────────────────────────────────────

  describe('createSupportConversation', () => {
    it('rejects an empty subject', async () => {
      await expect(
        service.createSupportConversation('client-1', {
          subject: '   ',
          category: 'GENERAL',
        } as any),
      ).rejects.toThrow('Support subject is required');
    });

    it('rejects opening support on a booking the user cannot access', async () => {
      prisma.booking.findFirst.mockResolvedValue(null);

      await expect(
        service.createSupportConversation('client-1', {
          subject: 'Payment issue',
          category: 'GENERAL',
          bookingId: 'bk-1',
        } as any),
      ).rejects.toThrow('You can only open support on bookings you can access');
    });

    it('reuses an existing open thread in the same category instead of opening a duplicate', async () => {
      const existing = makeConversationSummary({
        kind: ConversationKind.SUPPORT,
        supportCategory: 'GENERAL',
        supportStatus: SupportThreadStatus.OPEN,
      });
      prisma.conversation.findFirst.mockResolvedValue(existing);
      mockSummaryLookup(existing);

      await service.createSupportConversation('client-1', {
        subject: 'Payment issue',
        category: 'GENERAL',
      } as any);

      expect(prisma.conversation.create).not.toHaveBeenCalled();
    });

    it('opens a new thread as ESCALATED for dispute/refund/other categories and notifies every admin', async () => {
      prisma.conversation.findFirst.mockResolvedValue(null);
      prisma.user.findMany.mockResolvedValueOnce([
        { id: 'admin-1' },
        { id: 'admin-2' },
      ]);
      const created = makeConversationSummary({
        id: 'conv-support-1',
        kind: ConversationKind.SUPPORT,
        supportCategory: 'DISPUTE_HELP',
        supportStatus: SupportThreadStatus.ESCALATED,
        supportTicketNumber: 'SUP-00001',
        participantIds: ['client-1'],
      });
      prisma.conversation.create.mockResolvedValue(created);
      mockSummaryLookup(created);

      await service.createSupportConversation('client-1', {
        subject: 'Need a refund',
        category: 'DISPUTE_HELP',
      } as any);

      expect(prisma.conversation.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            kind: ConversationKind.SUPPORT,
            supportStatus: SupportThreadStatus.ESCALATED,
            supportTicketNumber: 'SUP-00001',
          }),
        }),
      );
      expect(notificationsService.createMany).toHaveBeenCalledWith(prisma, [
        expect.objectContaining({ userId: 'admin-1' }),
        expect.objectContaining({ userId: 'admin-2' }),
      ]);
    });

    it('opens a new thread as OPEN for a general category', async () => {
      prisma.conversation.findFirst.mockResolvedValue(null);
      prisma.user.findMany.mockResolvedValueOnce([]);
      const created = makeConversationSummary({
        kind: ConversationKind.SUPPORT,
        supportCategory: 'GENERAL',
        supportStatus: SupportThreadStatus.OPEN,
      });
      prisma.conversation.create.mockResolvedValue(created);
      mockSummaryLookup(created);

      await service.createSupportConversation('client-1', {
        subject: 'Question',
        category: 'GENERAL',
      } as any);

      expect(prisma.conversation.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            supportStatus: SupportThreadStatus.OPEN,
          }),
        }),
      );
    });
  });

  // ── updateSupportThread ──────────────────────────────────────────────

  describe('updateSupportThread', () => {
    it('re-checks the admin role at the service layer', async () => {
      await expect(
        service.updateSupportThread('client-1', 'conv-1', {
          status: 'RESOLVED',
        } as any),
      ).rejects.toThrow('Only admins can update support threads');
      expect(prisma.conversation.findFirst).not.toHaveBeenCalled();
    });

    it('throws NotFoundException for a conversation that is not a support thread', async () => {
      registerUser('admin-1', { role: UserRole.ADMIN });
      prisma.conversation.findFirst.mockResolvedValue(null);

      await expect(
        service.updateSupportThread('admin-1', 'conv-1', {
          status: 'RESOLVED',
        } as any),
      ).rejects.toThrow(NotFoundException);
    });

    it('adds the assigned admin to participantIds when reassigning', async () => {
      registerUser('admin-1', { role: UserRole.ADMIN });
      const access = makeConversationAccess({
        kind: ConversationKind.SUPPORT,
        participantIds: ['client-1'],
      });
      prisma.conversation.findFirst.mockResolvedValue(access);
      mockSummaryLookup(
        makeConversationSummary({
          kind: ConversationKind.SUPPORT,
          participantIds: ['client-1'],
        }),
      );

      await service.updateSupportThread('admin-1', 'conv-1', {
        assignedAdminUserId: 'admin-2',
      } as any);

      expect(prisma.conversation.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            assignedAdminUserId: 'admin-2',
            participantIds: ['client-1', 'admin-2'],
          }),
        }),
      );
    });
  });

  // ── sendMessage ───────────────────────────────────────────────────────

  describe('sendMessage', () => {
    it('throws NotFoundException when the caller is not a conversation participant (IDOR check)', async () => {
      registerUser('stranger');
      prisma.conversation.findFirst.mockResolvedValue(null);

      await expect(
        service.sendMessage('stranger', 'conv-1', {
          content: 'hi',
          type: 'TEXT',
        } as any),
      ).rejects.toThrow(NotFoundException);
    });

    it('rejects empty message content', async () => {
      prisma.conversation.findFirst.mockResolvedValue(makeConversationAccess());

      await expect(
        service.sendMessage('client-1', 'conv-1', {
          content: '   ',
          type: 'TEXT',
        } as any),
      ).rejects.toThrow('Message content is required');
    });

    it('requires completed onboarding before sending in a non-support conversation', async () => {
      prisma.conversation.findFirst.mockResolvedValue(makeConversationAccess());
      registerUser('client-1', { onboardingCompletedAt: null });

      await expect(
        service.sendMessage('client-1', 'conv-1', {
          content: 'hi',
          type: 'TEXT',
        } as any),
      ).rejects.toThrow(ForbiddenException);
    });

    it('does not require onboarding to reply in a support thread', async () => {
      const access = makeConversationAccess({
        kind: ConversationKind.SUPPORT,
        supportStatus: SupportThreadStatus.OPEN,
        participantIds: ['client-1'],
      });
      prisma.conversation.findFirst.mockResolvedValue(access);
      registerUser('client-1', { onboardingCompletedAt: null });
      prisma.user.findMany.mockResolvedValueOnce([]); // getAdminUserIds

      await expect(
        service.sendMessage('client-1', 'conv-1', {
          content: 'still need help',
          type: 'TEXT',
        } as any),
      ).resolves.toBeDefined();
    });

    it('notifies every other participant in a direct conversation', async () => {
      const access = makeConversationAccess({
        kind: ConversationKind.DIRECT,
        participantIds: ['client-1', 'artist-user-1'],
      });
      prisma.conversation.findFirst.mockResolvedValue(access);

      await service.sendMessage('client-1', 'conv-1', {
        content: 'hello there',
        type: 'TEXT',
      } as any);

      expect(notificationsService.createMany).toHaveBeenCalledWith(prisma, [
        expect.objectContaining({
          userId: 'artist-user-1',
          type: NotificationType.MESSAGE_RECEIVED,
        }),
      ]);
      expect(messagesGateway.emitMessage).toHaveBeenCalledWith(
        'conv-1',
        expect.objectContaining({ content: 'hello there' }),
      );
    });

    it('notifies admins plus other participants when a non-admin messages a support thread', async () => {
      const access = makeConversationAccess({
        kind: ConversationKind.SUPPORT,
        participantIds: ['client-1'],
        supportStatus: SupportThreadStatus.RESOLVED,
      });
      prisma.conversation.findFirst.mockResolvedValue(access);
      prisma.user.findMany.mockResolvedValueOnce([{ id: 'admin-1' }]);

      await service.sendMessage('client-1', 'conv-1', {
        content: 'reopening this',
        type: 'TEXT',
      } as any);

      expect(notificationsService.createMany).toHaveBeenCalledWith(prisma, [
        expect.objectContaining({ userId: 'admin-1' }),
      ]);
      // A non-admin reply reopens a resolved thread.
      expect(prisma.conversation.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            supportStatus: SupportThreadStatus.OPEN,
            resolvedAt: null,
          }),
        }),
      );
    });

    it('notifies only the other participants (not all admins again) when an admin replies to a support thread', async () => {
      const access = makeConversationAccess({
        kind: ConversationKind.SUPPORT,
        participantIds: ['client-1', 'admin-1'],
        assignedAdminUserId: null,
      });
      prisma.conversation.findFirst.mockResolvedValue(access);
      registerUser('admin-1', { role: UserRole.ADMIN });

      await service.sendMessage('admin-1', 'conv-1', {
        content: 'we are looking into it',
        type: 'TEXT',
      } as any);

      expect(notificationsService.createMany).toHaveBeenCalledWith(prisma, [
        expect.objectContaining({ userId: 'client-1' }),
      ]);
      expect(prisma.conversation.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            supportStatus: SupportThreadStatus.AWAITING_USER,
            assignedAdminUserId: 'admin-1',
          }),
        }),
      );
    });
  });

  // ── markConversationRead ─────────────────────────────────────────────

  describe('markConversationRead', () => {
    it('marks other senders unread messages as read and notifies participants over the socket', async () => {
      prisma.conversation.findFirst.mockResolvedValue(makeConversationAccess());

      const result = await service.markConversationRead('client-1', 'conv-1');

      expect(prisma.message.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            conversationId: 'conv-1',
            senderId: { not: 'client-1' },
            isRead: false,
          }),
          data: { isRead: true },
        }),
      );
      expect(messagesGateway.emitConversationUpdated).toHaveBeenCalledWith(
        ['client-1', 'artist-user-1'],
        'conv-1',
      );
      expect(result).toEqual({ success: true });
    });
  });
});
