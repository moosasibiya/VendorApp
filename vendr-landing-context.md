# Vendr Landing Page — Full Design & Code Context

> Drag this file into Claude to give it complete context about the Vendr landing page codebase, design system, and architecture before requesting changes.

---

## 1. Project Overview

**Vendr.Studio** is a pre-launch marketplace for verified photographers and videographers in South Africa. The landing page is a dark, cinematic, luxury-feeling pre-launch funnel with a waitlist signup. Launching 01/07/2026.

**Stack:** Next.js 16 (App Router), TypeScript, plain CSS (no Tailwind), pnpm monorepo (`@vendorapp/web`).

**Key files:**
- `apps/web/src/app/globals.css` — all landing page CSS, namespaced under `.vendr-landing`
- `apps/web/src/components/landing/VendrLanding.tsx` — root wrapper, mounts all sections
- `apps/web/src/components/landing/VendrNav.tsx` — fixed nav + scroll progress bar
- `apps/web/src/components/landing/VendrLoader.tsx` — curtain/bloom intro animation
- `apps/web/src/components/landing/VendrHero.tsx` — hero section
- `apps/web/src/components/landing/VendrCountdown.tsx` — launch countdown clock
- `apps/web/src/components/landing/VendrTicker.tsx` — scrolling marquee
- `apps/web/src/components/landing/VendrPromise.tsx` — two-card section (client vs creative)
- `apps/web/src/components/landing/VendrFounding.tsx` — founding-100 progress meter
- `apps/web/src/components/landing/VendrSignup.tsx` — waitlist form
- `apps/web/src/components/landing/VendrFooter.tsx` — footer

**Build command:** `pnpm --filter @vendorapp/web build`

---

## 2. Brand Identity & Design Tokens

### Color palette (CSS custom properties on `:root`)
```
--black:        #00001e   (global dark base)
--surface:      #06082a
--surface2:     #0b0e36
--violet:       #652263   (primary brand)
--violet-bright:#8a3285
--pink:         #b06ecc
--blue:         #1f2d6b   (secondary brand)
--blue-sky:     #cfe9ff   (primary text / highlight)
--gold:         #c9a96e
--text:         #cfe9ff
--muted:        rgba(207,233,255,.62)
```

### Landing-page-scoped tokens (on `.vendr-landing`)
```
--v-void:       #04050d   (deepest black)
--v-ink:        #080a18
--v-panel:      #0e1130
--v-paper:      #f3f4fb   (near-white headings)
--v-mist:       #cfe9ff   (body text)
--v-muted:      #6a90b0
--v-muted-dim:  #3a5570
--v-lilac:      #a0c8e8
--v-rose:       #b06898
--v-violet:     #652263
--v-magenta:    #8a3285
--v-line:       rgba(207,233,255,.1)
--v-line-soft:  rgba(207,233,255,.06)
--v-grad:       linear-gradient(102deg, #cfe9ff 0%, #cfe9ff 22%, #c060c0 52%, #8a3285 74%, #652263 100%)
--v-grad-btn:   linear-gradient(100deg, #1f2d6b 0%, #652263 52%, #8a3285 100%)
--v-ease:       cubic-bezier(.16,.84,.36,1)
--v-mx, --v-my: cursor position for spotlight (updated by JS)
```

### Typography
- **Headings:** Oswald, weight 200, uppercase, letter-spacing .005em, line-height .92
- **Body / UI:** Manrope, weight 300–600
- **Italic accents:** Playfair Display italic (`.v-ital` class) — used for emotionally charged words
- **Numeric:** Oswald, weight 200

### Visual language
- Deep space / night sky — dark navy, violet, magenta
- Glass-dark cards with `border: 1px solid rgba(31,45,107,.3)` and almost-black backgrounds
- Everything has generous letter-spacing, uppercase structure
- Luxury: sparse, cinematic, no clutter

---

## 3. Page Architecture & Layer Stack

### Fixed background layers (z-index order, bottom to top)
| z-index | Element | Purpose |
|---------|---------|---------|
| (body bg) | `body { background: #00001e }` | Canvas fallback |
| 0 (merged) | `.vendr-landing { background-attachment: fixed }` | **Primary background** — 4 radial glows + linear gradient, all in one declaration |
| 2 | `.v-vig` — `position:fixed; inset:0` | Cinema vignette: dark radial at edges |
| 55 | `.v-spot` — `position:fixed; inset:0; mix-blend-mode:screen` | Cursor spotlight |
| 100 | `header.v-header` — `position:fixed` | Transparent nav |
| 120 | `.v-progress` — `position:fixed; top:0; height:2px` | Scroll progress bar (gradient, no box-shadow) |
| 200 | `.v-curtain` — `position:fixed; inset:0` | Intro curtain (removed from DOM after 2500ms) |

### Page sections (in scroll order, inside `<main z-index:4>`)
1. **VendrHero** — full-height hero with conic ray fan (`.v-rays`, animated rotate) + glow orb + headline + CTAs
2. **VendrCountdown** — floating clock, launch timer
3. **VendrTicker** — `overflow:hidden` marquee strip
4. **VendrPromise** — 2-column card grid (client / creative), GPU-tilt on hover
5. **VendrFounding** — Founding-100 progress meter, animated counter
6. **VendrSignup** — waitlist form with custom accessible dropdown
7. **VendrFooter** — minimal

### Scroll reveal system
`.vendr-reveal` starts at `opacity:0; transform:translateY(36px) scale(.97); filter:blur(8px)` and transitions to visible when an `IntersectionObserver` adds `.vendr-visible`. Delay variants: `.d1`, `.d2`, `.d3` (0.12s, 0.24s, 0.36s steps). Directional variants: `.from-left`, `.from-right`.

---

## 4. Known Architecture Constraints (Important — Do Not Break These)

### DO NOT create new `position:fixed` elements with `opacity` animations
Animating `opacity` on a fixed element promotes it to a GPU compositor layer. When that layer's semi-transparent gradients overlap with `.vendr-landing`'s background on a different layer, the browser produces a visible horizontal compositing seam. **This bug was just fixed** by merging all background gradients into a single `.vendr-landing { background }` declaration.

### DO NOT add `box-shadow` to `.v-progress`
A `box-shadow` on the 2px fixed progress bar at `top:0` creates a visible horizontal purple glow stripe at the top of the viewport whenever the user has scrolled at all. It was removed deliberately.

### DO NOT put `background` in `.v-header`'s CSS transition
`transition: background` keeps the header on a permanent GPU compositor layer whose bottom edge (~78px from top) can show a hairline artifact. The transition is now `padding .4s ease` only.

### DO NOT add `backdrop-filter` to `.v-header`
Previously caused a visible horizontal seam at the header's bottom boundary. Removed.

### DO NOT touch `VendrPromise.tsx`
This file has intentional local changes that must be preserved.

### `background-attachment: fixed` caveat
`.vendr-landing` uses `background-attachment: fixed`, which means the background gradient is painted relative to the **viewport**, not the element. This is intentional (it stays fixed as you scroll, making the background feel like a sky). Any scroll-driven background effect must account for this — `background-attachment: fixed` means the browser ignores the element's scroll position when positioning the background. To make the gradient shift based on scroll, you need either: (a) remove `background-attachment: fixed` and use a very tall background or JS-driven CSS vars, or (b) use a separate absolutely-positioned element that responds to scroll.

---

## 5. Current `globals.css` (landing page section only)

```css
/* ─── VENDR LANDING PAGE ─── */
.vendr-landing {
  /* design tokens omitted — see Section 2 above */

  background:
    /* top blue glow (formerly .v-grain) */
    radial-gradient(120% 90% at 50% -10%, rgba(31,45,107,.2) 0%, rgba(31,45,107,.06) 38%, transparent 68%),
    /* bottom violet glow (formerly .v-grain) */
    radial-gradient(95% 76% at 50% 116%, rgba(101,34,99,.16) 0%, rgba(101,34,99,.05) 42%, transparent 72%),
    /* top violet bloom */
    radial-gradient(95% 80% at 50% -12%, rgba(101,34,99,.2) 0%, rgba(101,34,99,.08) 34%, transparent 66%),
    /* bottom blue bloom */
    radial-gradient(90% 72% at 50% 112%, rgba(31,45,107,.18) 0%, rgba(31,45,107,.07) 36%, transparent 68%),
    /* base gradient */
    linear-gradient(180deg, #050612 0%, #02030a 44%, #050612 100%);
  background-attachment: fixed;
}

.v-vig {
  position: fixed; inset: 0; z-index: 2; pointer-events: none;
  background: radial-gradient(135% 120% at 50% 28%, transparent 42%, rgba(0,0,0,.55) 100%);
}

.v-spot {
  position: fixed; inset: 0; z-index: 55; pointer-events: none;
  mix-blend-mode: screen;
  background: radial-gradient(420px circle at var(--v-mx) var(--v-my),
    rgba(207,233,255,.1), rgba(31,45,107,.06) 38%, transparent 68%);
}

.v-curtain {
  position: fixed; inset: 0; z-index: 200; pointer-events: none;
  background: #020208;
  animation: v-lights-on 1.7s cubic-bezier(.16,.84,.36,1) .25s forwards;
}
.v-curtain-bloom {
  position: absolute; left: 50%; top: 34%;
  width: 8px; height: 8px; border-radius: 50%;
  transform: translate(-50%,-50%) scale(.2);
  background: #e8f4ff;
  animation: v-bloom 1.7s cubic-bezier(.16,.84,.36,1) .25s forwards;
}
@keyframes v-lights-on {
  0%,60% { opacity: 1; }
  100%    { opacity: 0; visibility: hidden; }
}
@keyframes v-bloom {
  0%   { opacity: 0; transform: translate(-50%,-50%) scale(.2); }
  35%  { opacity: 1; box-shadow: 0 0 120px 30px rgba(101,34,99,.5); }
  100% { opacity: 0; transform: translate(-50%,-50%) scale(28); box-shadow: 0 0 400px 200px rgba(101,34,99,0); }
}

.v-progress {
  position: fixed; top: 0; left: 0; height: 2px; z-index: 120;
  background: linear-gradient(102deg, #cfe9ff 0%, #cfe9ff 22%, #c060c0 52%, #8a3285 74%, #652263 100%);
  transition: width .1s linear;
  pointer-events: none;
  /* NO box-shadow — would create horizontal glow band at top of viewport */
}

.v-header {
  position: fixed; top: 0; left: 0; right: 0; z-index: 100;
  padding: 26px 40px;
  display: flex; align-items: center; justify-content: space-between;
  transition: padding .4s ease;   /* NOT background — avoids compositor layer */
  background: transparent;
}
.v-header.scrolled {
  padding-top: 16px;
  padding-bottom: 16px;
}

/* Scroll reveal */
.vendr-landing .vendr-reveal {
  opacity: 0;
  transform: translateY(36px) scale(.97);
  filter: blur(8px);
  transition: opacity 1.1s var(--v-ease), transform 1.1s var(--v-ease), filter 1.1s var(--v-ease);
}
.vendr-landing .vendr-reveal.vendr-visible { opacity: 1; transform: none; filter: blur(0); }
.vendr-landing .vendr-reveal.d1 { transition-delay: .12s; }
.vendr-landing .vendr-reveal.d2 { transition-delay: .24s; }
.vendr-landing .vendr-reveal.d3 { transition-delay: .36s; }
.vendr-landing .vendr-reveal.from-left  { transform: translateX(-72px) scale(.96); }
.vendr-landing .vendr-reveal.from-right { transform: translateX(72px) scale(.96); }
.vendr-landing .vendr-reveal.from-left.vendr-visible,
.vendr-landing .vendr-reveal.from-right.vendr-visible { transform: none; }

/* Hero load animation */
.v-anim {
  opacity: 0; transform: translateY(40px); filter: blur(10px);
  animation: v-rise 1s var(--v-ease) var(--d, 0s) forwards;
}
@keyframes v-rise { to { opacity: 1; transform: none; filter: blur(0); } }

/* v-rays: conic fan inside hero, clips via hero overflow:hidden */
.v-rays {
  position: absolute; inset: -20% -20% auto -20%; height: 140%; z-index: -1;
  background: repeating-conic-gradient(
    from 200deg at 50% -8%,
    rgba(200,210,255,.07) 0deg .55deg,
    transparent .55deg 5deg
  );
  -webkit-mask-image: radial-gradient(70% 78% at 50% 8%, #000 0%, transparent 72%);
  mask-image: radial-gradient(70% 78% at 50% 8%, #000 0%, transparent 72%);
  animation: v-sway 14s ease-in-out infinite alternate;
}
@keyframes v-sway {
  from { transform: rotate(-1.2deg) scale(1.02); }
  to   { transform: rotate(1.2deg)  scale(1.05); }
}

.v-hero {
  position: relative; min-height: 100vh;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  text-align: center; padding: 100px 24px; overflow: hidden;
}
```

---

## 6. Component Source Files

### VendrLanding.tsx (root wrapper)
```tsx
"use client";
import { useEffect } from "react";
// ... imports of all section components

export function VendrLanding() {
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(".vendr-landing");
    if (!el) return;
    const onMove = (e: PointerEvent) => {
      el.style.setProperty("--v-mx", `${e.clientX}px`);
      el.style.setProperty("--v-my", `${e.clientY}px`);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <div className="vendr-landing" style={{ minHeight: "100vh", overflowX: "hidden", position: "relative" }}>
      <VendrLoader />
      {/* Background layers */}
      <div className="v-vig" aria-hidden="true" />
      <div className="v-spot" aria-hidden="true" />
      {/* Fixed nav */}
      <VendrNav />
      {/* Page sections */}
      <main style={{ position: "relative", zIndex: 4 }}>
        <VendrHero />
        <VendrCountdown />
        <VendrTicker />
        <VendrPromise />
        <VendrFounding />
        <VendrSignup />
      </main>
      <VendrFooter />
    </div>
  );
}
```

### VendrNav.tsx
```tsx
"use client";
import { useEffect, useState } from "react";

export function VendrNav() {
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const s = window.scrollY;
      setScrolled(s > 30);
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(docH > 0 ? Math.min(100, (s / docH) * 100) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={`v-header${scrolled ? " scrolled" : ""}`}>
      <div className="v-progress" style={{ width: `${progress}%` }} />
      <a href="#top" className="v-logo">VENDR<span>.</span>STUDIO</a>
      <a href="#join" className="v-nav-cta">
        <span className="v-nav-dot" />
        Join the Movement
      </a>
    </header>
  );
}
```

### VendrLoader.tsx
```tsx
"use client";
import { useEffect, useState } from "react";

export function VendrLoader() {
  const [removed, setRemoved] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setRemoved(true), 2500);
    return () => clearTimeout(t);
  }, []);
  if (removed) return null;
  return (
    <div className="v-curtain" aria-hidden="true">
      <div className="v-curtain-bloom" />
    </div>
  );
}
```

### VendrHero.tsx
```tsx
"use client";
export function VendrHero() {
  return (
    <section className="v-hero" id="top">
      <div className="v-rays" aria-hidden="true" />
      <div className="v-glow" aria-hidden="true" />  {/* animated blue orb */}

      <span className="v-eyebrow v-anim" style={{ "--d": ".5s" }}>
        Launching 01 · 07 · 2026
      </span>

      <h1>
        <span className="v-line"><i className="v-anim" style={{ "--d": ".7s" }}>Before the light,</i></span>
        <span className="v-line"><i className="v-anim" style={{ "--d": ".85s" }}>there is</i></span>
        <span className="v-line"><i className="v-anim v-grad-text" style={{ "--d": "1s" }}>darkness.</i></span>
      </h1>

      <p className="v-lead v-anim" style={{ marginTop: 34, "--d": "1.25s" }}>
        The trusted marketplace for <b>verified</b> photographers and videographers
        in South Africa. No more ghosting. No more scams. <b>Just craft.</b>
      </p>

      {/* CTA buttons: v-btn-outline (clients) + v-btn-ghost (creatives) */}
    </section>
  );
}
```

### VendrFounding.tsx (key section)
The Founding-100 section at `id="founding"` shows:
- Eyebrow: "03 · Founding 100"
- Headline: "The first 100 get *founding* status. Forever."
- Large animated counter (`v-count`) counting up to `insiderCount` fetched from API
- Progress meter (`.v-meter` + `.v-fill` + `.v-knob`) animates width to `(count/100)*100%`
- CTA button: "Claim your spot →"

### VendrSignup.tsx
Section `id="join"`, `padding: 120px 0`:
- Eyebrow: "04 · Early access"
- Headline: "Step into the *spotlight.*"
- Form: firstName, lastName, email, phone (+27 format), role dropdown
- On success: redirects to `/confirmed` page with referral data in URL params
- Custom accessible `role="listbox"` dropdown (no native `<select>`)

### VendrTicker.tsx
`overflow:hidden` marquee strip between countdown and promise sections. Uses `.v-track { animation: v-slide 32s linear infinite; will-change: transform }`. Text items separated by `.v-dot` (6px lilac circles).

### VendrCountdown.tsx
`<section className="v-section v-center">` — countdown to `2026-07-01T00:00:00+02:00`. Clock widget uses `.v-clock` (floating animation), `.v-unit`, `.v-num` (Oswald 200), `.v-lbl`.

---

## 7. Scroll Reveal Hook

`useScrollReveal` (in `./useScrollReveal.ts`) returns a ref. When the element enters the viewport (IntersectionObserver, threshold 0.18, rootMargin `-6%`), it adds `.vendr-visible` to the element. The ref is typed generically: `useScrollReveal<HTMLSpanElement>()`, `useScrollReveal<HTMLDivElement>()`, etc.

---

## 8. Interaction Details

### Cursor spotlight
`VendrLanding` listens to `pointermove` and sets `--v-mx` / `--v-my` CSS vars on `.vendr-landing`. The `.v-spot` div uses these in its `radial-gradient(420px circle at var(--v-mx) var(--v-my), ...)`. `mix-blend-mode: screen` creates a soft blue-white glow that follows the cursor.

### Card tilt (VendrPromise)
`useTilt()` hook: on `mousemove` over a `.v-card`, calculates normalized x/y offsets and sets `--rx`/`--ry` CSS vars, then adds `.v-tilting` (which applies `perspective(1000px) rotateX(var(--rx)) rotateY(var(--ry)) translateZ(8px)` with `transition: 0.08s linear`). On `mouseleave`, adds `.v-tilt-leave` for spring-back.

### Role select event
Clicking "I want to book creatives" / "I am a creative" buttons in the hero dispatches `CustomEvent("vendr:select-role", { detail: "client"|"creative" })`. `VendrSignup` listens for this and pre-fills the role dropdown.

### Founding progress
`VendrFounding` calls `fetchInsiderStats()` from `@/lib/api` to get `insiderCount`. Also re-fetches on `CustomEvent("vendr:insider-signup")` (dispatched after successful form submission). Falls back to 37 on error.

---

## 9. What Was Fixed (Important History)

### The horizontal seam bug (fixed in last session)
**Symptom:** A visible horizontal band/line appeared across the top of the viewport after the loader curtain faded out and persisted during scrolling.

**Root causes identified and fixed:**
1. `.v-grain` div (formerly `position:fixed; z-index:0`) had `animation: v-grain-drift` that animated `opacity`. This promoted it to a GPU compositor layer. Its semi-transparent radial gradients composited against `.vendr-landing`'s background on a *separate* layer, producing a visible compositing seam at the gradient transition boundary. **Fix:** Removed `.v-grain` entirely. Merged its two radial gradients directly into `.vendr-landing`'s `background` declaration (one layer = no seam).

2. `.v-progress` had `box-shadow: 0 0 14px rgba(101,34,99,.7)`. A 2px bar at `top:0` with 14px blur cast a purple horizontal glow band visible when `progress > 0%` (i.e. any scrolling). **Fix:** Removed `box-shadow`.

3. `.v-header` had `transition: background .4s ease, padding .4s ease`. Including `background` in the transition kept the header on a permanent GPU compositor layer. Its bottom edge (~78px from top) could show a hairline artifact between the header compositor tile and content below. **Fix:** Changed to `transition: padding .4s ease` only; added explicit `background: transparent` to base `.v-header` rule.

---

## 10. Aesthetic Reference Points

- **Vibe:** Deep space observatory, cinematic dark room, luxury pre-launch exclusivity
- **NOT:** Crypto/NFT dark mode, generic SaaS dark theme, flashy heavy particles
- **Movement:** Slow, breathing, inevitable — like watching a star field. Nothing jerky or attention-grabbing.
- **Color shifts:** Cold blue-navy (trust, depth) bleeds into violet (creativity, magic) bleeds into magenta (brand, warmth) — this is the emotional journey from top to bottom of the page.
- **Typography rhythm:** Ultra-light Oswald uppercase for impact, Playfair italic for emotional moments, Manrope for clarity.

---

## 11. Things That Must Stay Untouched

- `VendrPromise.tsx` — has intentional local changes, do not modify
- The existing `--v-grad` gradient direction and stops (used for text fills and the progress bar)
- The `useScrollReveal` hook behaviour
- The `vendr:select-role` and `vendr:insider-signup` custom event system
- POPIA compliance text in VendrSignup
- The `/confirmed` redirect flow

---

*Last updated: 2026-06-28. Build verified clean with `pnpm --filter @vendorapp/web build`.*
