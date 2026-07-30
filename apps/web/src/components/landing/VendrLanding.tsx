"use client";

import { useEffect, useRef } from "react";
import { VendrLoader } from "./VendrLoader";
import { VendrNav } from "./VendrNav";
import { VendrSectionIndicator } from "./VendrSectionIndicator";
import { VendrHero } from "./VendrHero";
import { VendrCountdown } from "./VendrCountdown";
import { VendrTicker } from "./VendrTicker";
import { VendrPromise } from "./VendrPromise";
import { VendrFounding } from "./VendrFounding";
import { VendrSignup } from "./VendrSignup";
import { VendrFooter } from "./VendrFooter";
import { RUNWAY_SECTIONS, setRunwaySnapshot } from "./runwayStore";

export function VendrLanding() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const previousRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";

    if (!window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      requestAnimationFrame(() => window.scrollTo({ top: 0, left: 0, behavior: "auto" }));
    }

    return () => {
      window.history.scrollRestoration = previousRestoration;
    };
  }, []);

  // Update the hero spotlight's CSS position on pointer move. Fine-pointer
  // only — touch devices never fire continuous pointermove, and the
  // spotlight is hidden for them in CSS anyway, but skipping the listener
  // avoids the no-op work entirely on those devices.
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(".vendr-landing");
    if (!el) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const onMove = (e: PointerEvent) => {
      el.style.setProperty("--v-mx", `${e.clientX}px`);
      el.style.setProperty("--v-my", `${e.clientY}px`);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  // Single shared scroll-progress driver for the whole page: one scroll
  // listener + one IntersectionObserver feed the eased "--v-scroll" CSS var
  // (background aura), the "data-active-section" attribute (CSS-driven
  // runway lighting per section) and the runwayStore (nav dots, progress
  // bar) — instead of every consumer attaching its own listener/observer.
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(".vendr-landing");
    if (!el) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sectionEls = RUNWAY_SECTIONS.map((s) => document.getElementById(s.id)).filter(
      (node): node is HTMLElement => node !== null,
    );
    const sectionIndex = new Map(sectionEls.map((node, i) => [node, i]));
    const visibleRatios = new Map<number, number>();

    let target = 0;
    let current = 0;
    let raf = 0;
    let activeIndex = 0;

    const applyActiveIndex = (next: number) => {
      if (next === activeIndex) return;
      activeIndex = next;
      el.dataset.activeSection = String(activeIndex);
      setRunwaySnapshot({ activeIndex, scrolled: el.dataset.scrolled === "1" });
    };

    const onScroll = () => {
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      target = docH > 0 ? Math.min(1, Math.max(0, window.scrollY / docH)) : 0;
      const scrolled = window.scrollY > 30;
      el.dataset.scrolled = scrolled ? "1" : "0";
      setRunwaySnapshot({ activeIndex, scrolled });
      if (reduceMotion) el.style.setProperty("--v-scroll", target.toFixed(4));
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const index = sectionIndex.get(entry.target as HTMLElement);
          if (index === undefined) return;
          visibleRatios.set(index, entry.isIntersecting ? entry.intersectionRatio : 0);
        });
        let best = 0;
        let bestRatio = -1;
        visibleRatios.forEach((ratio, index) => {
          if (ratio > bestRatio) {
            bestRatio = ratio;
            best = index;
          }
        });
        if (bestRatio > 0) applyActiveIndex(best);
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1], rootMargin: "-40% 0px -40% 0px" },
    );
    sectionEls.forEach((node) => observer.observe(node));

    onScroll();

    if (reduceMotion) {
      window.addEventListener("scroll", onScroll, { passive: true });
      return () => {
        window.removeEventListener("scroll", onScroll);
        observer.disconnect();
      };
    }

    const tick = () => {
      current += (target - current) * 0.07;
      el.style.setProperty("--v-scroll", current.toFixed(4));
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("scroll", onScroll);
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  // Background light field from the reference page.
  // Gated to fine-pointer, reasonably wide viewports: a continuously-animated
  // WebGL shader is a real battery/perf cost on mobile for a marketing splash
  // page. Ungated devices simply never get the canvas's "on" class, so they
  // fall through to the static .v-staticbg gradient underneath (see globals.css)
  // instead of an empty background.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    if (window.innerWidth < 768) return;

    const gl = canvas.getContext("webgl", {
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
    });
    if (!gl) return;

    const vertexSource = `
      attribute vec2 aPosition;
      varying vec2 vUv;
      void main() {
        vUv = aPosition * 0.5 + 0.5;
        gl_Position = vec4(aPosition, 0.0, 1.0);
      }
    `;

    const fragmentSource = `
      precision mediump float;
      varying vec2 vUv;
      uniform float uTime, uLight, uMouse;
      uniform vec2 uRes;
      uniform vec3 cBlue, cViolet, cMag, cPink;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453);
      }

      void main() {
        float aspect = uRes.x / uRes.y;
        vec2 p = vec2((vUv.x - 0.5) * aspect, vUv.y);
        vec3 col = mix(vec3(0.006, 0.009, 0.032), vec3(0.016, 0.02, 0.06), vUv.y);
        vec2 o = vec2(uMouse * 0.09, 1.28);
        vec2 d = p - o;
        float ang = atan(d.x, -d.y);
        float dist = length(d);
        float beams = pow(abs(sin(ang * 7.0 + uTime * 0.05)), 22.0) * 0.9
                    + pow(abs(sin(ang * 13.0 - uTime * 0.035)), 46.0) * 0.7
                    + pow(abs(sin(ang * 23.0 + uTime * 0.02)), 90.0) * 0.5;
        float fall = smoothstep(2.1, 0.12, dist);
        float energy = 0.10 + 0.95 * uLight;
        float ray = beams * fall * energy;
        float hue = clamp((p.x / aspect) + 0.5, 0.0, 1.0);
        vec3 rayCol = mix(mix(vec3(0.55, 0.72, 1.0), cViolet * 2.2, hue), cPink * 1.6, hue * hue);
        col += rayCol * ray * 0.34;
        float cone = smoothstep(0.42 - 0.18 * uLight, 0.0, abs(ang)) * fall;
        col += mix(cBlue, cPink, uLight) * cone * (0.05 + 0.5 * uLight);
        float pool = smoothstep(0.7, 0.0, length(vec2(p.x * 1.15, (vUv.y - 0.02) * 1.7)));
        col += mix(cViolet, cMag, uLight) * pool * uLight * 0.55;
        col += cBlue * 0.05 * (0.5 + 0.5 * sin(uTime * 0.4)) * smoothstep(1.4, 0.2, dist);
        float dust = 0.0;
        vec2 g1 = vec2(p.x, vUv.y - uTime * 0.012) * vec2(26.0, 15.0);
        vec2 id1 = floor(g1);
        vec2 f1 = fract(g1);
        float r1 = hash(id1);
        dust += smoothstep(0.10, 0.0, length(f1 - vec2(hash(id1 + 7.1), fract(r1 * 13.7)))) * step(0.94, r1) * (0.4 + 0.6 * sin(uTime * (1.0 + r1 * 3.0) + r1 * 40.0));
        vec2 g2 = vec2(p.x, vUv.y - uTime * 0.02) * vec2(44.0, 26.0);
        vec2 id2 = floor(g2);
        vec2 f2 = fract(g2);
        float r2 = hash(id2 + 3.3);
        dust += smoothstep(0.08, 0.0, length(f2 - vec2(hash(id2 + 2.7), fract(r2 * 9.1)))) * step(0.955, r2) * (0.4 + 0.6 * sin(uTime * (1.5 + r2 * 4.0) + r2 * 30.0)) * 0.7;
        col += vec3(0.75, 0.82, 1.0) * max(dust, 0.0) * fall * energy * 0.5;
        col += hash(vUv * uRes + uTime) * 0.02 - 0.01;
        gl_FragColor = vec4(col, 1.0);
      }
    `;

    const makeShader = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vertexShader = makeShader(gl.VERTEX_SHADER, vertexSource);
    const fragmentShader = makeShader(gl.FRAGMENT_SHADER, fragmentSource);
    const program = gl.createProgram();
    if (!vertexShader || !fragmentShader || !program) return;

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const position = gl.getAttribLocation(program, "aPosition");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const uniforms = {
      uTime: gl.getUniformLocation(program, "uTime"),
      uLight: gl.getUniformLocation(program, "uLight"),
      uMouse: gl.getUniformLocation(program, "uMouse"),
      uRes: gl.getUniformLocation(program, "uRes"),
      cBlue: gl.getUniformLocation(program, "cBlue"),
      cViolet: gl.getUniformLocation(program, "cViolet"),
      cMag: gl.getUniformLocation(program, "cMag"),
      cPink: gl.getUniformLocation(program, "cPink"),
    };

    gl.uniform3f(uniforms.cBlue, 0.122, 0.176, 0.42);
    gl.uniform3f(uniforms.cViolet, 0.396, 0.133, 0.388);
    gl.uniform3f(uniforms.cMag, 0.541, 0.196, 0.522);
    gl.uniform3f(uniforms.cPink, 0.753, 0.376, 0.753);

    let raf = 0;
    let targetLight = 0;
    let light = 0;
    let targetMouse = 0;
    let mouse = 0;
    let hidden = document.hidden;

    const resize = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.max(1, Math.floor(window.innerWidth * scale));
      const height = Math.max(1, Math.floor(window.innerHeight * scale));
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
      gl.uniform2f(uniforms.uRes, width, height);
    };

    const updateLight = () => {
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      targetLight = docH > 0 ? Math.min(1, Math.max(0, window.scrollY / docH)) : 0;
    };

    const updateMouse = (event: PointerEvent) => {
      if (window.matchMedia("(pointer:fine)").matches) {
        targetMouse = (event.clientX / window.innerWidth - 0.5) * 2;
      }
    };

    const onVisibility = () => {
      hidden = document.hidden;
    };

    const render = (time: number) => {
      if (!hidden) {
        light += (targetLight - light) * 0.06;
        mouse += (targetMouse - mouse) * 0.04;
        gl.uniform1f(uniforms.uTime, time * 0.001);
        gl.uniform1f(uniforms.uLight, light);
        gl.uniform1f(uniforms.uMouse, mouse);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      raf = requestAnimationFrame(render);
    };

    resize();
    updateLight();
    canvas.classList.add("on");
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", updateLight, { passive: true });
    window.addEventListener("pointermove", updateMouse, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    raf = requestAnimationFrame(render);

    return () => {
      canvas.classList.remove("on");
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", updateLight);
      window.removeEventListener("pointermove", updateMouse);
      document.removeEventListener("visibilitychange", onVisibility);
      cancelAnimationFrame(raf);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
    };
  }, []);

  return (
    <div className="vendr-landing" style={{ minHeight: "100vh", overflowX: "hidden", position: "relative" }}>
        {/* Curtain loader */}
        <VendrLoader />

        {/* Background layers */}
        <div className="v-staticbg" aria-hidden="true" />
        <canvas ref={canvasRef} className="v-lightfield" aria-hidden="true" />
        <div className="v-vig" aria-hidden="true" />
        <div className="v-grain" aria-hidden="true" />
        <div className="v-spot" aria-hidden="true" />

        {/* Fixed nav */}
        <VendrNav />
        <VendrSectionIndicator />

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
