"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, useSyncExternalStore } from "react";
import { canAnimateWebGL } from "@/lib/gpu";

// Particles is React Bits (MIT + Commons Clause), vendored next to this file.
// It is loaded after hydration (ssr:false), so the hero text is in the server HTML and the
// canvas never blocks first paint. The wrapper below is always rendered, so the solid
// background is there before the canvas mounts and nothing shifts.
const ParticlesCanvas = dynamic(() => import("./Particles"), {
  ssr: false,
  loading: () => null,
});

// The phone breakpoint drops the particle count; useSyncExternalStore keeps this render-pure.
const NARROW_QUERY = "(max-width: 640px)";

function subscribeNarrow(onChange: () => void) {
  const mq = window.matchMedia(NARROW_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

const readNarrow = () => window.matchMedia(NARROW_QUERY).matches;
const readNarrowOnServer = () => false;

/** Particle backdrop for the home hero. Fills the absolutely positioned .home-sky-backdrop parent. */
export function HomeParticles() {
  const narrow = useSyncExternalStore(subscribeNarrow, readNarrow, readNarrowOnServer);
  // Start WebGL when the main thread is idle, not during hydration, so it never blocks the first
  // interaction (Total Blocking Time). The solid background shows until then.
  // `still`: one static frame instead of an animation where animating would run on the CPU.
  const [idle, setIdle] = useState(false);
  const [still, setStill] = useState(false);
  useEffect(() => {
    const go = () => {
      setStill(!canAnimateWebGL());
      setIdle(true);
    };
    const ric = window.requestIdleCallback;
    if (ric) {
      const id = ric(go, { timeout: 2000 });
      return () => window.cancelIdleCallback(id);
    }
    const t = window.setTimeout(go, 600);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div className="home-particles" aria-hidden>
      {idle && (
      <ParticlesCanvas
        particleCount={narrow ? 150 : 200}
        particleSpread={4}
        speed={0.06}
        particleColors={["#eef2fa", "#eef2fa", "#eef2fa", "#eef2fa", "#f3c98b"]}
        particleBaseSize={140}
        glow={0.4}
        twinkle={0.25}
        connections
        connectionDistance={150}
        connectionOpacity={0.95}
        drift="up"
        driftSpeed={0.3}
        moveParticlesOnHover
        particleHoverFactor={0.5}
        hoverEffect="parallax"
        clickBurst={false}
        still={still}
      />
      )}
    </div>
  );
}
