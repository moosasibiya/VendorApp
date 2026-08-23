// Deterministic placeholder art for the mock catalogue. There are no real
// media assets yet, so every avatar/cover/gallery block is a gradient
// derived from a seed string instead of a broken <img> tag — same seed
// always renders the same gradient, so a given creator/service looks
// consistent across every screen it appears on.

const PALETTE: [string, string][] = [
  ["#1f2d6b", "#652263"],
  ["#652263", "#8a3285"],
  ["#2d4499", "#b06ecc"],
  ["#161b4e", "#652263"],
  ["#1f2d6b", "#2d4499"],
  ["#8a3285", "#101440"],
];

function hashSeed(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function gradientForSeed(seed: string): string {
  const [from, to] = PALETTE[hashSeed(seed) % PALETTE.length];
  const angle = 100 + (hashSeed(seed + "-angle") % 60);
  return `linear-gradient(${angle}deg, ${from} 0%, ${to} 100%)`;
}
