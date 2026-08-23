import Link from "next/link";

// Shared chrome for every legal page (/privacy, /terms) — extracted from
// what was previously a one-off inline-styled /privacy page so a second
// legal page doesn't duplicate ~150 lines of styling. Visual language
// matches the rest of the (landing) funnel intentionally: same dark
// gradient background, same Oswald/Manrope type pairing.

export type LegalSection = { heading: string; body: string[] };

type LegalPageShellProps = {
  eyebrow: string;
  title: string;
  effectiveDate: string;
  intro: string[];
  sections: LegalSection[];
};

export function LegalPageShell({ eyebrow, title, effectiveDate, intro, sections }: LegalPageShellProps) {
  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(60% 50% at 50% 0%, rgba(101,34,99,.28) 0%, transparent 60%), " +
          "radial-gradient(70% 55% at 50% 110%, rgba(31,45,107,.28) 0%, transparent 70%), " +
          "linear-gradient(180deg, #00001e 0%, #000005 100%)",
        color: "#cfe9ff",
      }}
    >
      {/* Nav */}
      <nav
        style={{
          position: "sticky",
          top: 0,
          zIndex: 60,
          padding: "16px clamp(20px,5vw,56px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: "rgba(0,0,15,.55)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
          borderBottom: "1px solid rgba(207,233,255,.09)",
        }}
      >
        <Link
          href="/"
          style={{
            fontFamily: "var(--font-oswald), Oswald, sans-serif",
            fontWeight: 300,
            fontSize: "clamp(13px,2.2vw,16px)",
            letterSpacing: "0.36em",
            textTransform: "uppercase",
            color: "#cfe9ff",
            textDecoration: "none",
          }}
        >
          VENDR<span style={{ color: "#b58bd6" }}>.</span>STUDIO
        </Link>
        <Link
          href="/#join"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            fontFamily: "var(--font-oswald), Oswald, sans-serif",
            fontWeight: 400,
            fontSize: 10,
            letterSpacing: "0.3em",
            textTransform: "uppercase",
            color: "#cfe9ff",
            textDecoration: "none",
            padding: "9px 16px",
            borderRadius: 999,
            background: "linear-gradient(135deg, #1f2d6b, #652263)",
            border: "none",
          }}
        >
          Join the waitlist
        </Link>
      </nav>

      {/* Content */}
      <main
        style={{
          maxWidth: 720,
          margin: "0 auto",
          padding: "clamp(48px,8vw,96px) clamp(20px,5vw,48px) clamp(64px,10vw,120px)",
        }}
      >
        {/* Header */}
        <div style={{ marginBottom: "clamp(40px,6vw,64px)" }}>
          <p
            style={{
              fontFamily: "var(--font-oswald), Oswald, sans-serif",
              fontWeight: 300,
              fontSize: 10,
              letterSpacing: "0.46em",
              textTransform: "uppercase",
              color: "rgba(207,233,255,.45)",
              marginBottom: 16,
            }}
          >
            {eyebrow}
          </p>
          <h1
            style={{
              fontFamily: "var(--font-oswald), Oswald, sans-serif",
              fontWeight: 300,
              fontSize: "clamp(32px,6vw,56px)",
              lineHeight: 0.95,
              letterSpacing: "-0.02em",
              textTransform: "uppercase",
              color: "#cfe9ff",
              margin: "0 0 20px",
            }}
          >
            {title}
          </h1>
          <p
            style={{
              fontFamily: "Manrope, var(--font-manrope), sans-serif",
              fontWeight: 300,
              fontSize: 12,
              color: "rgba(207,233,255,.35)",
              margin: 0,
              letterSpacing: "0.04em",
            }}
          >
            Effective date: {effectiveDate}
          </p>
        </div>

        {/* Intro paragraphs (un-headed framing text before the numbered/titled sections) */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16, marginBottom: "clamp(32px,5vw,48px)" }}>
          {intro.map((paragraph, index) => (
            <p
              key={`intro-${index}`}
              style={{
                fontFamily: "Manrope, var(--font-manrope), sans-serif",
                fontWeight: 300,
                fontSize: 14,
                lineHeight: 1.75,
                color: "rgba(207,233,255,.62)",
                margin: 0,
              }}
            >
              {paragraph}
            </p>
          ))}
        </div>

        {/* Sections */}
        <div style={{ display: "flex", flexDirection: "column", gap: "clamp(32px,5vw,48px)" }}>
          {sections.map(({ heading, body }) => (
            <section key={heading}>
              <h2
                style={{
                  fontFamily: "var(--font-oswald), Oswald, sans-serif",
                  fontWeight: 400,
                  fontSize: "clamp(14px,2vw,18px)",
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  color: "#cfe9ff",
                  margin: "0 0 12px",
                }}
              >
                {heading}
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {body.map((paragraph, index) => (
                  <p
                    key={index}
                    style={{
                      fontFamily: "Manrope, var(--font-manrope), sans-serif",
                      fontWeight: 300,
                      fontSize: 14,
                      lineHeight: 1.75,
                      color: "rgba(207,233,255,.62)",
                      margin: 0,
                    }}
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>

        {/* Footer nav */}
        <div
          style={{
            marginTop: "clamp(48px,8vw,80px)",
            paddingTop: 32,
            borderTop: "1px solid rgba(207,233,255,.09)",
            display: "flex",
            gap: 24,
            flexWrap: "wrap",
          }}
        >
          <Link
            href="/"
            style={{
              fontFamily: "Manrope, sans-serif",
              fontSize: 11,
              letterSpacing: "0.28em",
              textTransform: "uppercase",
              color: "rgba(207,233,255,.45)",
              textDecoration: "none",
            }}
          >
            ← Back to Home
          </Link>
          <Link
            href="/#join"
            style={{
              fontFamily: "Manrope, sans-serif",
              fontSize: 11,
              letterSpacing: "0.28em",
              textTransform: "uppercase",
              color: "rgba(207,233,255,.45)",
              textDecoration: "none",
            }}
          >
            Join the Waitlist
          </Link>
        </div>
      </main>
    </div>
  );
}
