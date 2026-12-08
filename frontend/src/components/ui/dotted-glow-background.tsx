"use client";

import { useEffect, useRef, useState } from "react";

type DottedGlowBackgroundProps = {
  className?: string;
  /** distance between dot centers in pixels */
  gap?: number;
  /** base radius of each dot in CSS px */
  radius?: number;
  /** dot color (will pulse by alpha) */
  color?: string;
  /** optional dot color for dark mode */
  darkColor?: string;
  /** shadow/glow color for bright dots */
  glowColor?: string;
  /** optional glow color for dark mode */
  darkGlowColor?: string;
  /** optional CSS variable name for light dot color (e.g. --color-zinc-900) */
  colorLightVar?: string;
  /** optional CSS variable name for dark dot color (e.g. --color-zinc-100) */
  colorDarkVar?: string;
  /** optional CSS variable name for light glow color */
  glowColorLightVar?: string;
  /** optional CSS variable name for dark glow color */
  glowColorDarkVar?: string;
  /** global opacity for the whole layer */
  opacity?: number;
  /** background radial fade opacity (0 = transparent background) */
  backgroundOpacity?: number;
  /** minimum per-dot speed in rad/s */
  speedMin?: number;
  /** maximum per-dot speed in rad/s */
  speedMax?: number;
  /** global speed multiplier for all dots */
  speedScale?: number;
  /** keep drawing frames (false renders one static frame and redraws on resize) */
  animate?: boolean;

  /** enable pointer attraction (fine pointers only) */
  magnetic?: boolean;
  /** influence radius of the pointer in CSS px */
  magnetRadius?: number;
  /** peak attraction acceleration in px/s^2 */
  magnetStrength?: number;
  /** spring constant pulling dots back to their origin */
  springStrength?: number;
  /** exponential velocity damping (higher = stops sooner) */
  damping?: number;
  /** maximum distance a dot may stray from its origin in CSS px */
  maxDisplacement?: number;
  /** selectors for elements that should stay clear of particles */
  exclusionSelectors?: string[];
  /** horizontal breathing room around the protected content */
  exclusionPaddingX?: number;
  /** vertical breathing room around the protected content */
  exclusionPaddingY?: number;
  /** width of the smooth density ramp outside the protected area */
  exclusionFeather?: number;
};

type Dot = {
  ox: number;
  oy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  speed: number;
  size: number;
  brightness: number;
  visible: boolean;
};

type Rect = { left: number; top: number; right: number; bottom: number };

const smoothstep = (value: number) => {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
};

/** Cheap deterministic hash so dots stay stable across frames and resizes. */
const hash = (a: number, b: number, c: number): number => {
  let h =
    Math.imul(a + 374761393, 668265263) ^
    Math.imul(b + 1013904223, 2246822519) ^
    Math.imul(c + 1, 3266489917);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/**
 * Canvas-based dotted background that randomly glows and dims.
 * - Uses a stable, slightly jittered grid of dots.
 * - Each dot gets its own phase + speed producing organic shimmering.
 * - Optional magnetic pointer attraction with spring-back physics.
 * - Optional protected region that keeps the hero content free of particles.
 * - Handles high-DPI and resizes via ResizeObserver.
 */
export const DottedGlowBackground = ({
  className,
  gap = 12,
  radius = 2,
  color = "rgba(0,0,0,0.7)",
  darkColor,
  glowColor = "rgba(0, 170, 255, 0.85)",
  darkGlowColor,
  colorLightVar,
  colorDarkVar,
  glowColorLightVar,
  glowColorDarkVar,
  opacity = 0.6,
  backgroundOpacity = 0,
  speedMin = 0.4,
  speedMax = 1.3,
  speedScale = 1,
  animate = true,
  magnetic = false,
  magnetRadius = 180,
  magnetStrength = 1500,
  springStrength = 11,
  damping = 7,
  maxDisplacement = 26,
  exclusionSelectors,
  exclusionPaddingX = 32,
  exclusionPaddingY = 24,
  exclusionFeather = 120,
}: DottedGlowBackgroundProps) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [resolvedColor, setResolvedColor] = useState<string>(color);
  const [resolvedGlowColor, setResolvedGlowColor] = useState<string>(glowColor);
  const exclusionSelectorKey = exclusionSelectors?.join(",") ?? "";

  // Resolve CSS variable value from the container or root
  const resolveCssVariable = (
    el: Element,
    variableName?: string,
  ): string | null => {
    if (!variableName) return null;
    const normalized = variableName.startsWith("--")
      ? variableName
      : `--${variableName}`;
    const fromEl = getComputedStyle(el as Element)
      .getPropertyValue(normalized)
      .trim();
    if (fromEl) return fromEl;
    const root = document.documentElement;
    const fromRoot = getComputedStyle(root).getPropertyValue(normalized).trim();
    return fromRoot || null;
  };

  const detectDarkMode = (): boolean => {
    const root = document.documentElement;
    // Fieldnotes stores the active theme on data-theme rather than a class.
    if (root.dataset.theme === "dark") return true;
    if (root.dataset.theme === "light") return false;
    if (root.classList.contains("dark")) return true;
    if (root.classList.contains("light")) return false;
    return (
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    );
  };

  // Keep resolved colors in sync with theme changes and prop updates
  useEffect(() => {
    const container = containerRef.current ?? document.documentElement;

    const compute = () => {
      const isDark = detectDarkMode();

      let nextColor: string = color;
      let nextGlow: string = glowColor;

      if (isDark) {
        const varDot = resolveCssVariable(container, colorDarkVar);
        const varGlow = resolveCssVariable(container, glowColorDarkVar);
        nextColor = varDot || darkColor || nextColor;
        nextGlow = varGlow || darkGlowColor || nextGlow;
      } else {
        const varDot = resolveCssVariable(container, colorLightVar);
        const varGlow = resolveCssVariable(container, glowColorLightVar);
        nextColor = varDot || nextColor;
        nextGlow = varGlow || nextGlow;
      }

      setResolvedColor(nextColor);
      setResolvedGlowColor(nextGlow);
    };

    compute();

    const mql = window.matchMedia
      ? window.matchMedia("(prefers-color-scheme: dark)")
      : null;
    const handleMql = () => compute();
    mql?.addEventListener?.("change", handleMql);

    const mo = new MutationObserver(() => compute());
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style", "data-theme"],
    });

    return () => {
      mql?.removeEventListener?.("change", handleMql);
      mo.disconnect();
    };
  }, [
    color,
    darkColor,
    glowColor,
    darkGlowColor,
    colorLightVar,
    colorDarkVar,
    glowColorLightVar,
    glowColorDarkVar,
  ]);

  useEffect(() => {
    const el = canvasRef.current;
    const container = containerRef.current;
    if (!el || !container) return;
    if (
      typeof ResizeObserver === "undefined" ||
      typeof IntersectionObserver === "undefined"
    ) {
      return;
    }

    const ctx = el.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let stopped = false;
    let isVisible = true;
    let lastFrame = 0;

    const dpr = Math.min(Math.max(1, window.devicePixelRatio || 1), 2);

    // Protected region (ellipse) derived from the hero content in viewport space.
    const exclusion = {
      cx: 0,
      cy: 0,
      rx: 1,
      ry: 1,
      feather: 0.2,
    };

    let dots: Dot[] = [];

    const densityAt = (x: number, y: number): number => {
      const nx = (x - exclusion.cx) / exclusion.rx;
      const ny = (y - exclusion.cy) / exclusion.ry;
      const d2 = nx * nx + ny * ny;
      if (d2 <= 1) return 0;
      const d = Math.sqrt(d2);
      if (d >= 1 + exclusion.feather) return 1;
      return smoothstep((d - 1) / exclusion.feather);
    };

    const insideExclusion = (x: number, y: number): boolean => {
      const nx = (x - exclusion.cx) / exclusion.rx;
      const ny = (y - exclusion.cy) / exclusion.ry;
      return nx * nx + ny * ny <= 1;
    };

    const collectRects = (target: Element): Rect[] => {
      const rects: Rect[] = [];
      const addRect = (r: DOMRect) => {
        if (r.width > 1 && r.height > 1) {
          rects.push({
            left: r.left,
            top: r.top,
            right: r.right,
            bottom: r.bottom,
          });
        }
      };

      const range = document.createRange();
      const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();
      while (node) {
        if (node.textContent && node.textContent.trim()) {
          range.selectNodeContents(node);
          for (const r of Array.from(range.getClientRects())) addRect(r);
        }
        node = walker.nextNode();
      }

      // Include padding around links/buttons that contain little text.
      for (const el of Array.from(target.querySelectorAll("a, button"))) {
        addRect(el.getBoundingClientRect());
      }

      if (rects.length === 0) addRect(target.getBoundingClientRect());
      return rects;
    };

    const measureExclusion = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(rect.width, 1);
      const height = Math.max(rect.height, 1);

      let content: Rect | null = null;
      if (exclusionSelectorKey) {
        for (const selector of exclusionSelectorKey.split(",")) {
          const target = document.querySelector(selector);
          if (!target) continue;
          for (const r of collectRects(target)) {
            content = content
              ? {
                  left: Math.min(content.left, r.left),
                  top: Math.min(content.top, r.top),
                  right: Math.max(content.right, r.right),
                  bottom: Math.max(content.bottom, r.bottom),
                }
              : r;
          }
        }
      }

      if (content) {
        exclusion.cx =
          (content.left + content.right) / 2 - rect.left;
        exclusion.cy =
          (content.top + content.bottom) / 2 - rect.top;
        exclusion.rx =
          (content.right - content.left) / 2 + exclusionPaddingX;
        exclusion.ry =
          (content.bottom - content.top) / 2 + exclusionPaddingY;
      } else {
        exclusion.cx = width * 0.5;
        exclusion.cy = height * 0.42;
        exclusion.rx = Math.max(260, width * 0.3);
        exclusion.ry = Math.max(190, height * 0.23);
      }

      // Keep the ellipse inside sane bounds so a stale layout read cannot
      // swallow the whole particle field.
      exclusion.rx = Math.min(Math.max(exclusion.rx, 120), width * 0.92);
      exclusion.ry = Math.min(Math.max(exclusion.ry, 100), height * 0.9);
      exclusion.feather =
        exclusionFeather / Math.max(1, (exclusion.rx + exclusion.ry) / 2);

      for (const dot of dots) {
        dot.visible = densityAt(dot.ox, dot.oy) > 0;
      }
    };

    const resize = () => {
      const { width, height } = container.getBoundingClientRect();
      el.width = Math.max(1, Math.floor(width * dpr));
      el.height = Math.max(1, Math.floor(height * dpr));
      el.style.width = `${Math.floor(width)}px`;
      el.style.height = `${Math.floor(height)}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      measureExclusion();
    };

    const ro = new ResizeObserver(() => {
      resize();
      redrawStatic();
    });
    ro.observe(container);
    resize();

    const regenDots = () => {
      dots = [];
      const { width, height } = container.getBoundingClientRect();
      const cols = Math.ceil(width / gap) + 2;
      const rows = Math.ceil(height / gap) + 2;
      const min = Math.min(speedMin, speedMax);
      const max = Math.max(speedMin, speedMax);
      const span = Math.max(max - min, 0);
      const jitter = gap * 0.34;

      for (let i = -1; i < cols; i++) {
        for (let j = -1; j < rows; j++) {
          const x =
            i * gap + (j % 2 === 0 ? 0 : gap * 0.5) + (hash(i, j, 1) - 0.5) * jitter;
          const y = j * gap + (hash(i, j, 2) - 0.5) * jitter;
          dots.push({
            ox: x,
            oy: y,
            x,
            y,
            vx: 0,
            vy: 0,
            phase: hash(i, j, 3) * Math.PI * 2,
            speed: min + hash(i, j, 4) * span,
            size: radius * (0.62 + hash(i, j, 5) * 0.8),
            brightness: 0.55 + hash(i, j, 6) * 0.45,
            visible: true,
          });
        }
      }

      measureExclusion();
    };

    regenDots();

    const pointer = { x: 0, y: 0, active: false, inside: false };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const rect = container.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      pointer.active = true;
    };

    const resetPointer = () => {
      pointer.active = false;
    };

    // Reusable buckets keep per-frame allocations and canvas state changes low.
    const BUCKETS = 12;
    const HALO_BUCKETS = 6;
    const buckets: number[][] = Array.from({ length: BUCKETS }, () => []);
    const haloBuckets: number[][] = Array.from(
      { length: HALO_BUCKETS },
      () => [],
    );

    const draw = (now: number) => {
      if (stopped) return;
      if (!isVisible) {
        lastFrame = now;
        raf = requestAnimationFrame(draw);
        return;
      }
      const { width, height } = container.getBoundingClientRect();

      const dt = lastFrame
        ? Math.min(Math.max((now - lastFrame) / 1000, 0.001), 0.05)
        : 0.016;
      lastFrame = now;

      ctx.clearRect(0, 0, el.width, el.height);

      // optional subtle background fade for depth (defaults to 0 = transparent)
      if (backgroundOpacity > 0) {
        const grad = ctx.createRadialGradient(
          width * 0.5,
          height * 0.4,
          Math.min(width, height) * 0.1,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.7,
        );
        grad.addColorStop(0, "rgba(0,0,0,0)");
        grad.addColorStop(
          1,
          `rgba(0,0,0,${Math.min(Math.max(backgroundOpacity, 0), 1)})`,
        );
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      const time = (now / 1000) * Math.max(speedScale, 0);
      const pointerActive =
        magnetic && pointer.active && !insideExclusion(pointer.x, pointer.y);
      const radiusSq = magnetRadius * magnetRadius;
      const damp = Math.exp(-Math.max(damping, 0.01) * dt);

      for (const bucket of buckets) bucket.length = 0;
      for (const bucket of haloBuckets) bucket.length = 0;

      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        if (!d.visible) continue;

        let proximity = 0;

        if (pointerActive) {
          const dx = pointer.x - d.x;
          const dy = pointer.y - d.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < radiusSq && distSq > 0.25) {
            const dist = Math.sqrt(distSq);
            const falloff = 1 - dist / magnetRadius;
            proximity = falloff * falloff;
          }
        }

        // Spring back to the dot's origin plus an optional magnetic pull.
        let ax = (d.ox - d.x) * springStrength;
        let ay = (d.oy - d.y) * springStrength;

        if (proximity > 0) {
          const dx = pointer.x - d.x;
          const dy = pointer.y - d.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const pull = magnetStrength * proximity;
          ax += (dx / dist) * pull;
          ay += (dy / dist) * pull;
        }

        d.vx = (d.vx + ax * dt) * damp;
        d.vy = (d.vy + ay * dt) * damp;

        // Guard against extreme values during tab restores or long frames.
        const speed = Math.hypot(d.vx, d.vy);
        if (speed > 900) {
          const scale = 900 / speed;
          d.vx *= scale;
          d.vy *= scale;
        }

        d.x += d.vx * dt;
        d.y += d.vy * dt;

        const offX = d.x - d.ox;
        const offY = d.y - d.oy;
        const offset = Math.hypot(offX, offY);
        if (offset > maxDisplacement) {
          const scale = maxDisplacement / offset;
          d.x = d.ox + offX * scale;
          d.y = d.oy + offY * scale;
          d.vx *= 0.5;
          d.vy *= 0.5;
        }

        // Keep dots outside the protected hero region without drawing a hard
        // ring: the density ramp already fades to zero at the boundary.
        if (densityAt(d.x, d.y) === 0) {
          let nx = (d.x - exclusion.cx) / exclusion.rx;
          let ny = (d.y - exclusion.cy) / exclusion.ry;
          let len = Math.hypot(nx, ny);
          if (len < 1e-4) {
            nx = (d.ox - exclusion.cx) / exclusion.rx;
            ny = (d.oy - exclusion.cy) / exclusion.ry;
            len = Math.hypot(nx, ny) || 1;
          }
          const scale = 1.01 / len;
          d.x = exclusion.cx + nx * scale * exclusion.rx;
          d.y = exclusion.cy + ny * scale * exclusion.ry;
          d.vx *= 0.35;
          d.vy *= 0.35;
        }

        const density = densityAt(d.x, d.y);
        if (density <= 0.004) continue;

        const mod = (time * d.speed + d.phase) % 2;
        const lin = mod < 1 ? mod : 2 - mod;
        let alpha =
          (0.16 + 0.56 * lin) * d.brightness * density * opacity;
        if (proximity > 0) alpha *= 1 + 1.15 * proximity;
        if (alpha <= 0.008) continue;
        if (alpha > 1) alpha = 1;

        const bucket = Math.min(
          BUCKETS - 1,
          Math.floor(alpha * BUCKETS),
        );
        buckets[bucket].push(i);

        if (lin > 0.52 || proximity > 0.12) {
          const haloBucket = Math.min(
            HALO_BUCKETS - 1,
            Math.floor((alpha * 0.35 + proximity * 0.4) * HALO_BUCKETS),
          );
          haloBuckets[haloBucket].push(i);
        }
      }

      // Base dots, batched by opacity so the canvas state changes ~12 times.
      ctx.fillStyle = resolvedColor;
      for (let b = 0; b < BUCKETS; b++) {
        const list = buckets[b];
        if (list.length === 0) continue;
        ctx.globalAlpha = (b + 0.5) / BUCKETS;
        ctx.beginPath();
        for (const index of list) {
          const d = dots[index];
          ctx.moveTo(d.x + d.size, d.y);
          ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
        }
        ctx.fill();
      }

      // Soft halo pass for pulsing and cursor-adjacent dots.
      ctx.fillStyle = resolvedGlowColor;
      for (let b = 0; b < HALO_BUCKETS; b++) {
        const list = haloBuckets[b];
        if (list.length === 0) continue;
        ctx.globalAlpha = 0.05 + (b / HALO_BUCKETS) * 0.12;
        ctx.beginPath();
        for (const index of list) {
          const d = dots[index];
          const halo = d.size * 2.8;
          ctx.moveTo(d.x + halo, d.y);
          ctx.arc(d.x, d.y, halo, 0, Math.PI * 2);
        }
        ctx.fill();
      }

      ctx.globalAlpha = 1;

      if (animate) raf = requestAnimationFrame(draw);
    };

    const redrawStatic = () => {
      if (animate || stopped) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(draw);
    };

    const measureSoon = () => {
      if (stopped) return;
      measureExclusion();
      redrawStatic();
    };

    const handleResize = () => {
      resize();
      regenDots();
      redrawStatic();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.1 },
    );
    observer.observe(container);

    // Re-measure when the hero content itself changes (fonts, wrapping,
    // typewriter copy). ResizeObserver alone misses text mutations.
    let contentObserver: ResizeObserver | null = null;
    let contentMutation: MutationObserver | null = null;
    if (exclusionSelectorKey) {
      const targets = exclusionSelectorKey
        .split(",")
        .map((selector) => document.querySelector(selector))
        .filter((target): target is Element => Boolean(target));
      if (targets.length > 0) {
        let queued = false;
        const remeasure = () => {
          if (queued || stopped) return;
          queued = true;
          requestAnimationFrame(() => {
            queued = false;
            if (!stopped) measureSoon();
          });
        };
        contentObserver = new ResizeObserver(remeasure);
        contentMutation = new MutationObserver(remeasure);
        for (const target of targets) {
          contentObserver.observe(target);
          contentMutation.observe(target, {
            subtree: true,
            childList: true,
            characterData: true,
          });
        }
      }
    }

    const handleFonts = () => {
      void document.fonts?.ready.then(measureSoon).catch(() => undefined);
    };
    handleFonts();

    window.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    window.addEventListener("pointercancel", resetPointer);
    window.addEventListener("blur", resetPointer);
    document.addEventListener("pointerleave", resetPointer);
    window.addEventListener("resize", handleResize);
    raf = requestAnimationFrame(draw);

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      contentObserver?.disconnect();
      contentMutation?.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointercancel", resetPointer);
      window.removeEventListener("blur", resetPointer);
      document.removeEventListener("pointerleave", resetPointer);
      window.removeEventListener("resize", handleResize);
      observer.disconnect();
      ro.disconnect();
    };
  }, [
    gap,
    radius,
    resolvedColor,
    resolvedGlowColor,
    opacity,
    backgroundOpacity,
    speedMin,
    speedMax,
    speedScale,
    animate,
    magnetic,
    magnetRadius,
    magnetStrength,
    springStrength,
    damping,
    maxDisplacement,
    exclusionSelectorKey,
    exclusionPaddingX,
    exclusionPaddingY,
    exclusionFeather,
  ]);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ position: "absolute", inset: 0 }}
    >
      <canvas
        ref={canvasRef}
        style={{ display: "block", width: "100%", height: "100%" }}
      />
    </div>
  );
};
