import { Bell, KeyRound, Lock, User, UserCog, type LucideIcon } from "lucide-react";

export type SettingsSection = {
  slug: string;
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
};

export const SETTINGS_SECTIONS: SettingsSection[] = [
  {
    slug: "account",
    href: "/settings/account",
    label: "Account",
    description: "Login details and account type",
    icon: UserCog,
  },
  {
    slug: "profile",
    href: "/settings/profile",
    label: "Profile",
    description: "How you appear to others on Vendr",
    icon: User,
  },
  {
    slug: "notifications",
    href: "/settings/notifications",
    label: "Notifications",
    description: "Email, push and message alerts",
    icon: Bell,
  },
  {
    slug: "privacy",
    href: "/settings/privacy",
    label: "Privacy",
    description: "Who can see your activity",
    icon: Lock,
  },
  {
    slug: "security",
    href: "/settings/security",
    label: "Security",
    description: "Password and sign-in security",
    icon: KeyRound,
  },
];
