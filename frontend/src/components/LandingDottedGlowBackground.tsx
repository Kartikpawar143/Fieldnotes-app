import { useEffect, useState } from "react";
import { DottedGlowBackground } from "./ui/dotted-glow-background";
import { usePrefersReducedMotion } from "../lib/usePrefersReducedMotion";

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(
    () => typeof window !== "undefined" && window.matchMedia(query).matches,
  );

  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);

  return matches;
}

function supportsAnimatedCanvas(): boolean {
  if (typeof window === "undefined") return false;
  if (typeof ResizeObserver === "undefined" || typeof IntersectionObserver === "undefined") return false;
  return Boolean(document.createElement("canvas").getContext("2d"));
}

/** Hero blocks that must stay free of particles. */
const HERO_EXCLUSION_SELECTORS = [
  ".fn-hero-eyebrow",
  ".fn-hero h1",
  ".fn-hero-lead",
  ".fn-hero-actions",
];

/**
 * Fieldnotes landing-page background.
 *
 * Uses Aceternity's DottedGlowBackground with the prop configuration from the
 * official dotted-glow-background-demo-2 registry entry. The demo's placeholder
 * hero content is intentionally not rendered.
 *
 * Extensions on top of the registry source:
 * - magnetic pointer attraction with spring-back physics (desktop only)
 * - a measured hero exclusion zone that keeps the heading and CTAs clean
 * - reduced-motion and unsupported-canvas fallbacks
 */
export function LandingDottedGlowBackground() {
  const reducedMotion = usePrefersReducedMotion();
  const compact = useMediaQuery("(max-width: 640px)");
  const coarsePointer = useMediaQuery("(pointer: coarse)");
  const [animatedSupported] = useState(supportsAnimatedCanvas);
  const staticOnly = !animatedSupported;
  const magnetic = !reducedMotion && !compact && !coarsePointer;

  return (
    <div className="fn-dotted-glow-layer" aria-hidden="true">
      {staticOnly ? (
        <div className="fn-dotted-glow-static" />
      ) : (
        <DottedGlowBackground
          className="fn-dotted-glow-canvas"
          animate={!reducedMotion}
          opacity={1}
          gap={compact ? 20 : 14}
          radius={compact ? 1.4 : 1.6}
          colorLightVar="--fn-dotted-dot-light"
          glowColorLightVar="--fn-dotted-glow-light"
          colorDarkVar="--fn-dotted-dot-dark"
          glowColorDarkVar="--fn-dotted-glow-dark"
          backgroundOpacity={0}
          speedMin={0.3}
          speedMax={1.6}
          speedScale={compact ? 0.6 : 1}
          magnetic={magnetic}
          magnetRadius={compact ? 140 : 190}
          magnetStrength={compact ? 1100 : 1700}
          springStrength={11}
          damping={7}
          maxDisplacement={compact ? 18 : 28}
          exclusionSelectors={HERO_EXCLUSION_SELECTORS}
          exclusionPaddingX={compact ? 18 : 36}
          exclusionPaddingY={compact ? 18 : 30}
          exclusionFeather={compact ? 70 : 130}
        />
      )}
    </div>
  );
}
