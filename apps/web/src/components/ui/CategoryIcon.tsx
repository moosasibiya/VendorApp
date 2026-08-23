import { Camera, Code2, Megaphone, PartyPopper, PenTool, Sparkles, Video, type LucideIcon } from "lucide-react";

// Explicit name -> component map (rather than indexing into the lucide
// module dynamically) so an unrecognised category icon name fails safe to
// a generic icon instead of a runtime crash or an `any` cast.
const ICONS: Record<string, LucideIcon> = {
  Camera,
  Video,
  PenTool,
  Code2,
  Megaphone,
  PartyPopper,
};

export function CategoryIcon({ name, size = 16 }: { name: string; size?: number }) {
  const Icon = ICONS[name] ?? Sparkles;
  return <Icon size={size} aria-hidden="true" />;
}
