"use client";

import { useEffect } from "react";

const CLICKABLE_SELECTOR =
  "a, button, [role='button'], [role='option'], summary, select, label, .v-card";
const TEXT_SELECTOR = "input, textarea";

export default function CursorEffects() {
  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    // Reduced motion (or a touch/coarse pointer) means no custom cursor at
    // all — critically, that also means never adding "has-custom-cursor",
    // so the native cursor is left alone rather than hidden with nothing
    // to replace it.
    if (!finePointer || reducedMotion) {
      return;
    }

    document.body.classList.add("has-custom-cursor");

    const dot = document.getElementById("app-cursor-dot");
    const ring = document.getElementById("app-cursor-ring");
    if (!dot || !ring) {
      return () => document.body.classList.remove("has-custom-cursor");
    }

    let pointerX = window.innerWidth / 2;
    let pointerY = window.innerHeight / 2;
    let dotX = pointerX;
    let dotY = pointerY;
    let ringX = pointerX;
    let ringY = pointerY;
    let opacity = 0;
    // Hidden until the pointer actually moves inside the viewport, and
    // faded back out over a text field (where the native caret takes over)
    // or once the pointer leaves the window entirely.
    let overWindow = false;
    let overText = false;
    let frameId = 0;
    let hidden = document.hidden;

    const onMouseMove = (event: MouseEvent) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      overWindow = true;
    };

    // Backgrounded tabs still get an occasional rAF tick from the browser,
    // but there's nothing to animate toward while hidden — skip the work
    // entirely rather than recomputing an unseen cursor position.
    const onVisibilityChange = () => {
      hidden = document.hidden;
    };

    // mouseleave/mouseenter on the document (unlike mouseout/mouseover,
    // which bubble from every element the pointer crosses) only fire when
    // the pointer actually leaves or re-enters the viewport.
    const onWindowLeave = () => {
      overWindow = false;
    };
    const onWindowEnter = () => {
      overWindow = true;
    };

    const onPointerOver = (event: Event) => {
      const target = event.target as Element | null;
      if (target?.closest(TEXT_SELECTOR)) {
        overText = true;
        document.body.classList.remove("cursor-hover");
      } else if (target?.closest(CLICKABLE_SELECTOR)) {
        overText = false;
        document.body.classList.add("cursor-hover");
      }
    };

    const onPointerOut = (event: Event) => {
      const target = event.target as Element | null;
      if (target?.closest(TEXT_SELECTOR)) {
        overText = false;
      } else if (target?.closest(CLICKABLE_SELECTOR)) {
        document.body.classList.remove("cursor-hover");
      }
    };

    const animate = () => {
      if (hidden) {
        frameId = window.requestAnimationFrame(animate);
        return;
      }

      // Dot tracks tightly (feels precise); the ring trails with more lag
      // (feels weighted) — the gap between the two is what reads as
      // "premium" rather than a cursor rigidly glued to the pointer.
      dotX += (pointerX - dotX) * 0.35;
      dotY += (pointerY - dotY) * 0.35;
      ringX += (pointerX - ringX) * 0.14;
      ringY += (pointerY - ringY) * 0.14;

      const targetOpacity = overWindow && !overText ? 1 : 0;
      opacity += (targetOpacity - opacity) * 0.2;

      dot.style.transform = `translate3d(${dotX}px, ${dotY}px, 0) translate(-50%, -50%)`;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
      dot.style.opacity = String(opacity);
      ring.style.opacity = String(opacity * 0.9);

      frameId = window.requestAnimationFrame(animate);
    };

    frameId = window.requestAnimationFrame(animate);

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    document.addEventListener("mouseleave", onWindowLeave);
    document.addEventListener("mouseenter", onWindowEnter);
    document.addEventListener("mouseover", onPointerOver);
    document.addEventListener("mouseout", onPointerOut);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseleave", onWindowLeave);
      document.removeEventListener("mouseenter", onWindowEnter);
      document.removeEventListener("mouseover", onPointerOver);
      document.removeEventListener("mouseout", onPointerOut);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      document.body.classList.remove("has-custom-cursor", "cursor-hover");
    };
  }, []);

  return (
    <>
      <div aria-hidden="true" id="app-cursor-ring" />
      <div aria-hidden="true" id="app-cursor-dot" />
    </>
  );
}
