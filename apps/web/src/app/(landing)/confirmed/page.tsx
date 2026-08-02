"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getCountdownState, getLaunchDate, type CountdownState } from "@/lib/launch-date";
import { VendrCountdown } from "@/components/landing/VendrCountdown";
import { VendrFooter } from "@/components/landing/VendrFooter";
import { useScrollReveal } from "@/components/landing/useScrollReveal";

// Drives only the caption under <VendrCountdown/> (which renders its own
// digits from the same lib/launch-date source) — kept separate rather than
// threading status back out of that component for one line of copy.
function useCountdownStatus(): CountdownState {
  const [state, setState] = useState<CountdownState>({ status: "tba" });
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(getCountdownState());
    const id = setInterval(() => setState(getCountdownState()), 1000);
    return () => clearInterval(id);
  }, []);
  return state;
}

const STEPS = [
  {
    n: "01", t: "Check your inbox",
    b: <>We&apos;ve sent an email confirming your place, along with your referral link if you&apos;re eligible.</>,
  },
  {
    n: "02", t: "Refer a friend",
    b: <>Share the invite link from your email. Every referral moves you up the founding list.</>,
  },
  {
    n: "03", t: "Follow along",
    b: <>Stay close to <em>@vendr.studio</em> on Instagram and TikTok — launch details drop there first.</>,
  },
];

// This page is a static, generic acknowledgement — deliberately parameter-
// free. It used to carry name/role/position/referral-code/invite-link/
// duplicate-status in the query string (readable in browser history and
// frontend logs); the signup API no longer returns any of that to the
// browser (it also never reveals whether an email already existed), so
// there is nothing personal left to render here or to protect behind a
// redirect. Anyone can safely land on /confirmed directly.
export default function ConfirmedPage() {
  const countdown = useCountdownStatus();
  const launchDateLabel = getLaunchDate()?.toLocaleDateString("en-ZA", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  // Same header-shrink + top progress beam as the landing nav, minus the
  // multi-section runway tracking VendrNav/VendrLanding do — this page is
  // one continuous scene, so a plain scroll position is all it needs.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(".vendr-landing");
    const onScroll = () => {
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docH > 0 ? Math.min(1, Math.max(0, window.scrollY / docH)) : 0;
      el?.style.setProperty("--v-scroll", pct.toFixed(4));
      setScrolled(window.scrollY > 30);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const sealRef = useScrollReveal<HTMLDivElement>();
  const kickerRef = useScrollReveal<HTMLDivElement>();
  const headingRef = useScrollReveal<HTMLHeadingElement>();
  const subtitleRef = useScrollReveal<HTMLParagraphElement>();
  const stepsHeadingRef = useScrollReveal<HTMLDivElement>();
  const step0Ref = useScrollReveal<HTMLDivElement>();
  const step1Ref = useScrollReveal<HTMLDivElement>();
  const step2Ref = useScrollReveal<HTMLDivElement>();
  const stepRefs = [step0Ref, step1Ref, step2Ref];

  return (
    <div className="vendr-landing" style={{ minHeight: "100vh", overflowX: "hidden", position: "relative" }}>
      {/* Same shared background layers as the landing page */}
      <div className="v-staticbg" aria-hidden="true" />
      <div className="v-vig" aria-hidden="true" />
      <div className="v-grain" aria-hidden="true" />

      <header className={`v-header${scrolled ? " scrolled" : ""}`} aria-label="Vendr navigation">
        <div className="v-progress" aria-hidden="true" />
        <Link href="/" className="v-logo">
          VENDR<span>.</span>STUDIO
        </Link>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Link href="/" className="v-nav-cta">Home</Link>
          <Link href="/#join" className="v-nav-cta">
            <span className="v-nav-dot" aria-hidden="true" />
            Sign up
          </Link>
        </div>
      </header>

      <main style={{ position: "relative", zIndex: 4 }}>
        <section className="v-section v-center" style={{ paddingTop: "clamp(120px,16vw,160px)" }}>
          <div className="v-container" style={{ maxWidth: 640 }}>
            <div ref={sealRef} className="vendr-reveal" style={{
              position: "relative", width: 70, height: 70, borderRadius: "50%", margin: "0 auto 22px",
              display: "flex", alignItems: "center", justifyContent: "center",
              background: "radial-gradient(circle at 38% 34%, rgba(207,233,255,.30), rgba(101,34,99,.22))",
              border: "1px solid rgba(207,233,255,.32)",
              boxShadow: "0 0 70px rgba(160,200,232,.32), 0 0 26px rgba(101,34,99,.4), inset 0 1px 0 rgba(255,255,255,.12)",
            }}>
              <svg width="32" height="24" viewBox="0 0 32 24" fill="none" aria-hidden="true">
                <path d="M2 13 L11 21 L30 3" stroke="var(--v-paper)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>

            <div ref={kickerRef} className="v-eyebrow vendr-reveal" style={{ fontSize: 12, letterSpacing: ".4em", justifyContent: "center" }}>
              Insider Programme
            </div>

            <h1 ref={headingRef} className="vendr-reveal d1" style={{ fontSize: "clamp(38px,7vw,80px)", marginTop: 20 }}>
              You&apos;re <em>on the list.</em>
            </h1>

            <p ref={subtitleRef} className="v-lead vendr-reveal d2" style={{ margin: "20px auto 0" }}>
              We&apos;ve received your request. Check your email — if you&apos;re eligible,
              your Insider details and referral link will be on their way.
            </p>
          </div>
        </section>

        <section className="v-section v-center">
          <div ref={stepsHeadingRef} className="v-eyebrow vendr-reveal" style={{ fontSize: 12 }}>
            What happens next
          </div>

          <div style={{
            marginTop: 38, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px,1fr))",
            gap: "clamp(14px,2.4vw,22px)", width: "100%", maxWidth: 820,
          }}>
            {STEPS.map(({ n, t, b }, i) => (
              <div key={n} ref={stepRefs[i]} className="v-panel vendr-reveal" style={{ padding: "28px 24px 26px", textAlign: "left" }}>
                <div style={{ fontSize: 9, letterSpacing: ".5em", textTransform: "uppercase", color: "var(--v-lilac)", marginBottom: 18, display: "flex", alignItems: "center", gap: 10 }}>
                  <span aria-hidden="true" style={{ width: 5, height: 5, borderRadius: "50%", background: "var(--v-lilac)", boxShadow: "0 0 8px rgba(160,200,232,.6)", display: "inline-block" }} />
                  {n}
                </div>
                <h3 style={{ margin: "0 0 12px", fontSize: "clamp(16px,2vw,20px)" }}>{t}</h3>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.68, color: "var(--v-muted)" }}>{b}</p>
              </div>
            ))}
          </div>
        </section>

        <VendrCountdown />
        <p style={{
          textAlign: "center", marginTop: -20, marginBottom: 40,
          fontSize: 11, letterSpacing: ".2em", textTransform: "uppercase", color: "var(--v-muted)",
        }}>
          {countdown.status === "counting"
            ? <>Platform launches <strong style={{ color: "var(--v-paper)", fontWeight: 500 }}>{launchDateLabel}</strong> · you&apos;re on the list</>
            : <>We&apos;ll email you the moment your Insider invite is confirmed</>}
        </p>
      </main>

      <VendrFooter />
    </div>
  );
}
