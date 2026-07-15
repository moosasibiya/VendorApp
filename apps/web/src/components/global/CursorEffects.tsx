"use client";

import { useEffect } from "react";

const INTERACTIVE_SELECTOR =
  "a, button, [role='button'], summary, input, textarea, select, label, .v-card";

export default function CursorEffects() {
  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (!finePointer) {
      return;
    }

    document.body.classList.add("has-custom-cursor");
    if (reducedMotion) {
      return () => {
        document.body.classList.remove("has-custom-cursor");
        document.body.classList.remove("cursor-hover");
      };
    }

    const cursor = document.getElementById("app-cursor");
    if (!cursor) {
      return;
    }

    let pointerX = window.innerWidth / 2;
    let pointerY = window.innerHeight / 2;
    let cursorX = pointerX;
    let cursorY = pointerY;
    let targetScale = 1;
    let scale = 1;
    let targetOpacity = 0;
    let opacity = 0;
    let frameId = 0;

    const onMouseMove = (event: MouseEvent) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      targetOpacity = document.body.classList.contains("cursor-hover") ? 0.75 : 1;
    };

    const onMouseLeave = () => {
      document.body.classList.remove("cursor-hover");
      targetScale = 1;
      targetOpacity = 0;
    };

    const onMouseEnter = () => {
      targetOpacity = document.body.classList.contains("cursor-hover") ? 0.75 : 1;
    };

    const onPointerOver = (event: Event) => {
      if ((event.target as Element | null)?.closest(INTERACTIVE_SELECTOR)) {
        document.body.classList.add("cursor-hover");
        targetScale = 2.6;
        targetOpacity = 0.75;
      }
    };

    const onPointerOut = (event: Event) => {
      if ((event.target as Element | null)?.closest(INTERACTIVE_SELECTOR)) {
        document.body.classList.remove("cursor-hover");
        targetScale = 1;
        targetOpacity = 1;
      }
    };

    const animateCursor = () => {
      cursorX += (pointerX - cursorX) * 0.18;
      cursorY += (pointerY - cursorY) * 0.18;
      scale += (targetScale - scale) * 0.18;
      opacity += (targetOpacity - opacity) * 0.18;
      cursor.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0) translate(-50%, -50%) scale(${scale})`;
      cursor.style.opacity = String(opacity);
      frameId = window.requestAnimationFrame(animateCursor);
    };

    frameId = window.requestAnimationFrame(animateCursor);

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("mouseout", onMouseLeave);
    window.addEventListener("mouseover", onMouseEnter);
    document.addEventListener("mouseover", onPointerOver);
    document.addEventListener("mouseout", onPointerOut);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseout", onMouseLeave);
      window.removeEventListener("mouseover", onMouseEnter);
      document.removeEventListener("mouseover", onPointerOver);
      document.removeEventListener("mouseout", onPointerOut);
      document.body.classList.remove("has-custom-cursor");
      document.body.classList.remove("cursor-hover");
    };
  }, []);

  return <div aria-hidden="true" id="app-cursor" />;
}
