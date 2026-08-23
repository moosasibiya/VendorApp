// Shared shapes for every mock dataset under lib/mock-data. Mirrors the
// rough shape the real API is expected to return later, so swapping the
// index.ts query functions for real fetch calls shouldn't require touching
// these types or the screens that consume them.

export type Category = {
  slug: string;
  name: string;
  description: string;
  icon: string; // lucide-react icon name, resolved by CategoryIcon
};

export type PortfolioItem = {
  id: string;
  title: string;
  seed: string; // drives the placeholder gradient (see lib/mock-data/placeholder)
};

export type SocialLink = {
  label: string;
  handle: string;
};

export type Creator = {
  id: string;
  username: string;
  name: string;
  initials: string;
  seed: string;
  location: string;
  categorySlugs: string[];
  bio: string;
  rating: number;
  reviewCount: number;
  verified: boolean;
  responseTime: string;
  memberSince: string;
  socialLinks: SocialLink[];
  portfolio: PortfolioItem[];
};

export type GalleryItem = {
  id: string;
  seed: string;
};

export type Service = {
  id: string;
  slug: string;
  title: string;
  categorySlug: string;
  creatorUsername: string;
  shortDescription: string;
  description: string;
  priceFrom: number;
  currency: string;
  deliveryTime: string;
  deliverables: string[];
  gallery: GalleryItem[];
  rating: number;
  reviewCount: number;
  featured: boolean;
  tags: string[];
};

export type Review = {
  id: string;
  targetType: "service" | "creator";
  targetId: string; // service slug or creator username
  author: string;
  rating: number;
  date: string;
  comment: string;
};

export type BookingStatus = "active" | "pending" | "completed" | "cancelled";

export type Booking = {
  id: string;
  serviceTitle: string;
  serviceSlug: string;
  counterpartName: string;
  counterpartUsername: string;
  date: string;
  price: number;
  currency: string;
  status: BookingStatus;
  createdAt: string;
  notes: string;
};

export type Message = {
  id: string;
  senderId: "me" | "them";
  text: string;
  sentAt: string;
};

export type Conversation = {
  id: string;
  participantName: string;
  participantUsername: string;
  participantInitials: string;
  participantSeed: string;
  lastMessagePreview: string;
  lastMessageAt: string;
  unreadCount: number;
  messages: Message[];
};

export type CurrentUser = {
  id: string;
  name: string;
  username: string;
  email: string;
  initials: string;
  seed: string;
  accountType: "client" | "creator";
  location: string;
  memberSince: string;
};
