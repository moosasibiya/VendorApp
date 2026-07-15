"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

export const VENDR_REF_KEY = "vendr_ref";

export default function InsiderPage() {
  const params = useParams();
  const router = useRouter();

  useEffect(() => {
    const raw = typeof params.code === "string" ? params.code : "";
    const code = raw.trim().toUpperCase();

    if (code) {
      try {
        localStorage.setItem(VENDR_REF_KEY, code);
      } catch {
        // localStorage unavailable (private browsing, storage quota, etc.) — proceed without storing
      }
    }

    // Always redirect. An unknown or garbage code still sends the visitor to signup.
    router.replace("/#join");
  }, [params.code, router]);

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background:
          "radial-gradient(60% 50% at 50% 0%, rgba(101,34,99,.30) 0%, transparent 60%), " +
          "radial-gradient(70% 55% at 50% 110%, rgba(31,45,107,.30) 0%, transparent 70%), " +
          "linear-gradient(180deg, #00001e 0%, #000005 100%)",
        fontFamily: "var(--font-oswald), Oswald, sans-serif",
      }}
    >
      <div style={{ textAlign: "center" }}>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: "50%",
            border: "1px solid rgba(207,233,255,.2)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 24px",
            background: "radial-gradient(circle at 38% 34%, rgba(207,233,255,.15), rgba(101,34,99,.12))",
          }}
        >
          <svg width="18" height="14" viewBox="0 0 32 24" fill="none" aria-hidden="true">
            <path d="M2 13 L11 21 L30 3" stroke="#CFE9FF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <p
          style={{
            fontWeight: 300,
            fontSize: 11,
            letterSpacing: "0.4em",
            textTransform: "uppercase",
            color: "rgba(207,233,255,.45)",
            margin: 0,
          }}
        >
          You were invited
        </p>
      </div>
    </div>
  );
}
