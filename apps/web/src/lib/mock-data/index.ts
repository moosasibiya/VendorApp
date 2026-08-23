// Mock data access layer for the Vendr app shell. Every screen reads
// through the functions below rather than importing the raw arrays
// directly — they're already `async` and return the same shapes a real API
// client would, so swapping the implementation for `fetch` calls later
// shouldn't require changing any call site, just this file.

import { CATEGORIES, getCategoryBySlug } from "./categories";
import { CREATORS, getCreatorByUsername, getCreatorsByCategory } from "./creators";
import {
  SERVICES,
  getFeaturedServices,
  getServiceBySlug,
  getServicesByCategory,
  getServicesByCreator,
} from "./services";
import { getReviewsForTarget } from "./reviews";
import { BOOKINGS, getBookingById, getBookingsByStatus } from "./bookings";
import { CONVERSATIONS, getConversationById, getConversationByUsername } from "./messages";
import { CURRENT_USER } from "./current-user";
import type { Booking, Category, Conversation, Creator, CurrentUser, Review, Service } from "./types";

export * from "./types";
export { gradientForSeed } from "./placeholder";
export { CATEGORY_LOOKUP } from "./category-lookup";

export async function listCategories(): Promise<Category[]> {
  return CATEGORIES;
}

export async function getCategory(slug: string): Promise<Category | undefined> {
  return getCategoryBySlug(slug);
}

export async function listServices(): Promise<Service[]> {
  return SERVICES;
}

export async function getService(slug: string): Promise<Service | undefined> {
  return getServiceBySlug(slug);
}

export async function listServicesByCategory(categorySlug: string): Promise<Service[]> {
  return getServicesByCategory(categorySlug);
}

export async function listServicesByCreator(username: string): Promise<Service[]> {
  return getServicesByCreator(username);
}

export async function listFeaturedServices(): Promise<Service[]> {
  return getFeaturedServices();
}

export async function listRecommendedServices(limit = 8): Promise<Service[]> {
  return [...SERVICES].sort((a, b) => b.rating - a.rating).slice(0, limit);
}

export async function listCreators(): Promise<Creator[]> {
  return CREATORS;
}

export async function getCreator(username: string): Promise<Creator | undefined> {
  return getCreatorByUsername(username);
}

export async function listCreatorsByCategory(categorySlug: string): Promise<Creator[]> {
  return getCreatorsByCategory(categorySlug);
}

export async function listFeaturedCreators(limit = 4): Promise<Creator[]> {
  return [...CREATORS].sort((a, b) => b.rating - a.rating).slice(0, limit);
}

export async function listReviewsFor(targetType: Review["targetType"], targetId: string): Promise<Review[]> {
  return getReviewsForTarget(targetType, targetId);
}

export async function listBookings(): Promise<Booking[]> {
  return BOOKINGS;
}

export async function getBooking(id: string): Promise<Booking | undefined> {
  return getBookingById(id);
}

export async function listBookingsByStatus(status: Booking["status"]): Promise<Booking[]> {
  return getBookingsByStatus(status);
}

export async function listConversations(): Promise<Conversation[]> {
  return CONVERSATIONS;
}

export async function getConversation(id: string): Promise<Conversation | undefined> {
  return getConversationById(id);
}

export async function getConversationForCreator(username: string): Promise<Conversation | undefined> {
  return getConversationByUsername(username);
}

export async function getCurrentUser(): Promise<CurrentUser> {
  return CURRENT_USER;
}
