import { Compass, Heart, MessageCircle, CalendarCheck, User, type LucideIcon } from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

// The five primary destinations called for in the app navigation spec.
// Settings is deliberately not here — it lives inside /profile as a
// secondary action, keeping this list short on both desktop and mobile.
export const NAV_ITEMS: NavItem[] = [
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/saved", label: "Saved", icon: Heart },
  { href: "/messages", label: "Messages", icon: MessageCircle },
  { href: "/bookings", label: "Bookings", icon: CalendarCheck },
  { href: "/profile", label: "Profile", icon: User },
];
