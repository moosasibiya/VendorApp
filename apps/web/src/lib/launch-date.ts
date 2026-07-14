// Single source of truth for the platform launch date shown in countdowns and copy.
//
// Set NEXT_PUBLIC_LAUNCH_DATE (ISO 8601, e.g. "2026-09-01T00:00:00+02:00") once a
// real date is confirmed. There is intentionally no in-code fallback *date* —
// the previous hardcoded 2026-07-01 target quietly passed and left the public
// countdown frozen at 00:00:00 for two weeks. Falling back to "no date" instead
// forces every consumer to render an explicit "TBA" state rather than a wrong one.
const LAUNCH_DATE_ENV = process.env.NEXT_PUBLIC_LAUNCH_DATE?.trim();

export function getLaunchDate(): Date | null {
  if (!LAUNCH_DATE_ENV) return null;
  const parsed = new Date(LAUNCH_DATE_ENV);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export type CountdownState =
  | { status: "counting"; d: string; h: string; m: string; s: string }
  | { status: "tba" }
  | { status: "passed" };

const pad = (n: number) => String(Math.max(0, n)).padStart(2, "0");

export function getCountdownState(): CountdownState {
  const launch = getLaunchDate();
  if (!launch) return { status: "tba" };

  const diff = launch.getTime() - Date.now();
  if (diff <= 0) return { status: "passed" };

  return {
    status: "counting",
    d: pad(Math.floor(diff / 864e5)),
    h: pad(Math.floor((diff % 864e5) / 36e5)),
    m: pad(Math.floor((diff % 36e5) / 6e4)),
    s: pad(Math.floor((diff % 6e4) / 1e3)),
  };
}
