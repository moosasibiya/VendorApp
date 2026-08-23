import type { Review } from "./types";

export const REVIEWS: Review[] = [
  {
    id: "rv-1",
    targetType: "service",
    targetId: "editorial-portrait-session",
    author: "Naledi K.",
    rating: 5,
    date: "3 weeks ago",
    comment: "Lindiwe made the whole session feel effortless — the gallery came back exactly on time and the retouching was tasteful, not overdone.",
  },
  {
    id: "rv-2",
    targetType: "service",
    targetId: "editorial-portrait-session",
    author: "Michael R.",
    rating: 5,
    date: "2 months ago",
    comment: "Used these for a speaker profile and they were the best headshots I've had done. Booking again for the whole team.",
  },
  {
    id: "rv-3",
    targetType: "service",
    targetId: "brand-launch-film",
    author: "Founders Collective",
    rating: 5,
    date: "1 month ago",
    comment: "Thabo understood the brief in one call and the film exceeded what we pitched to the client. Worth every rand.",
  },
  {
    id: "rv-4",
    targetType: "service",
    targetId: "short-form-social-editing",
    author: "Priya S.",
    rating: 5,
    date: "1 week ago",
    comment: "Fastest turnaround I've had for edits and the hooks actually pulled numbers up on our first posts. Recurring client now.",
  },
  {
    id: "rv-5",
    targetType: "service",
    targetId: "brand-identity-system",
    author: "The Coastal Co.",
    rating: 5,
    date: "2 weeks ago",
    comment: "Amahle delivered a system that actually holds up across packaging, signage and social — no scrambling to reinterpret it later.",
  },
  {
    id: "rv-6",
    targetType: "creator",
    targetId: "lindiwe.m",
    author: "Devon P.",
    rating: 5,
    date: "1 month ago",
    comment: "Second time booking Lindiwe and the consistency is what keeps me coming back — same quality, every time.",
  },
  {
    id: "rv-7",
    targetType: "creator",
    targetId: "thabo.films",
    author: "Aisha M.",
    rating: 4,
    date: "3 months ago",
    comment: "Great creative eye. Delivery slipped by a couple of days but he communicated the whole way through.",
  },
  {
    id: "rv-8",
    targetType: "creator",
    targetId: "amahle.designs",
    author: "Restaurant Group SA",
    rating: 5,
    date: "6 weeks ago",
    comment: "Amahle is now our go-to for anything brand related. Fast, opinionated in the right ways, easy to work with.",
  },
];

export function getReviewsForTarget(targetType: Review["targetType"], targetId: string): Review[] {
  return REVIEWS.filter((review) => review.targetType === targetType && review.targetId === targetId);
}
