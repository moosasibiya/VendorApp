import type { Conversation } from "./types";

export const CONVERSATIONS: Conversation[] = [
  {
    id: "conv-thabo-films",
    participantName: "Thabo Khumalo",
    participantUsername: "thabo.films",
    participantInitials: "TK",
    participantSeed: "thabo-k",
    lastMessagePreview: "Shot list looks good — locking in the 4th for the recce.",
    lastMessageAt: "2h ago",
    unreadCount: 2,
    messages: [
      { id: "m1", senderId: "them", text: "Hey! Got your booking for the brand film — excited about this one.", sentAt: "Mon, 09:14" },
      { id: "m2", senderId: "me", text: "Likewise. I'll send the shot list reference deck today.", sentAt: "Mon, 09:20" },
      { id: "m3", senderId: "them", text: "Perfect, that'll help me plan the lighting setup.", sentAt: "Mon, 09:22" },
      { id: "m4", senderId: "me", text: "Just sent it over — let me know if the pacing on the second half makes sense.", sentAt: "Tue, 14:02" },
      { id: "m5", senderId: "them", text: "Shot list looks good — locking in the 4th for the recce.", sentAt: "2h ago" },
    ],
  },
  {
    id: "conv-naledi-social",
    participantName: "Naledi Pretorius",
    participantUsername: "naledi.social",
    participantInitials: "NP",
    participantSeed: "naledi-p",
    lastMessagePreview: "September calendar is drafted, sending for review tomorrow.",
    lastMessageAt: "5h ago",
    unreadCount: 0,
    messages: [
      { id: "m1", senderId: "them", text: "August wrap report is in your inbox — reach was up 18% month over month.", sentAt: "Fri, 11:00" },
      { id: "m2", senderId: "me", text: "Love to hear it, thank you. Any early thoughts on September themes?", sentAt: "Fri, 15:40" },
      { id: "m3", senderId: "them", text: "September calendar is drafted, sending for review tomorrow.", sentAt: "5h ago" },
    ],
  },
  {
    id: "conv-amahle-designs",
    participantName: "Amahle Dlamini",
    participantUsername: "amahle.designs",
    participantInitials: "AD",
    participantSeed: "amahle-d",
    lastMessagePreview: "Can you confirm the print run size before I finalise specs?",
    lastMessageAt: "Yesterday",
    unreadCount: 1,
    messages: [
      { id: "m1", senderId: "them", text: "First concepts for the packaging are attached — three directions to react to.", sentAt: "Wed, 10:05" },
      { id: "m2", senderId: "me", text: "These are great, leaning toward direction two.", sentAt: "Wed, 16:12" },
      { id: "m3", senderId: "them", text: "Can you confirm the print run size before I finalise specs?", sentAt: "Yesterday" },
    ],
  },
  {
    id: "conv-sipho-codes",
    participantName: "Sipho Nkosi",
    participantUsername: "sipho.codes",
    participantInitials: "SN",
    participantSeed: "sipho-n",
    lastMessagePreview: "No rush — send the copy whenever it's ready and I'll slot in the build.",
    lastMessageAt: "2 days ago",
    unreadCount: 0,
    messages: [
      { id: "m1", senderId: "me", text: "Still finalising copy on our end, might be another week.", sentAt: "Mon, 08:30" },
      { id: "m2", senderId: "them", text: "No rush — send the copy whenever it's ready and I'll slot in the build.", sentAt: "2 days ago" },
    ],
  },
  {
    id: "conv-lindiwe-m",
    participantName: "Lindiwe Mokoena",
    participantUsername: "lindiwe.m",
    participantInitials: "LM",
    participantSeed: "lindiwe-m",
    lastMessagePreview: "Gallery's live — link should be in your email now too.",
    lastMessageAt: "3 weeks ago",
    unreadCount: 0,
    messages: [
      { id: "m1", senderId: "them", text: "Session was great, editing now — gallery in about 5 days.", sentAt: "3 weeks ago" },
      { id: "m2", senderId: "them", text: "Gallery's live — link should be in your email now too.", sentAt: "3 weeks ago" },
    ],
  },
];

export function getConversationById(id: string): Conversation | undefined {
  return CONVERSATIONS.find((conversation) => conversation.id === id);
}

export function getConversationByUsername(username: string): Conversation | undefined {
  return CONVERSATIONS.find((conversation) => conversation.participantUsername === username);
}
