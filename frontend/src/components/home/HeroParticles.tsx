import { useMemo } from 'react';

interface Particle {
  id: number;
  left: string;
  top: string;
  size: number;
  duration: number;
  delay: number;
  driftX: number;
  opacity: number;
}

// Deterministic-enough pseudo-randomness is unnecessary here — this is a pure
// client SPA with no SSR/hydration to keep in sync, so plain Math.random() at
// mount is fine. Generated once via useMemo so particles don't jump around on
// re-render.
function makeParticles(count: number): Particle[] {
  return Array.from({ length: count }, (_, id) => ({
    id,
    left: `${Math.random() * 100}%`,
    top: `${15 + Math.random() * 75}%`,
    size: 2 + Math.random() * 3,
    duration: 10 + Math.random() * 12,
    delay: -Math.random() * 20,
    driftX: -20 + Math.random() * 40,
    opacity: 0.25 + Math.random() * 0.4,
  }));
}

// Low particle count + a single shared CSS keyframe (see
// `particle-drift` in tailwind.config.js) driven by per-particle CSS
// variables, rather than a canvas render loop — cheap enough to run
// continuously without a measurable perf or battery cost.
export default function HeroParticles() {
  const particles = useMemo(() => makeParticles(24), []);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {particles.map((p) => (
        <span
          key={p.id}
          className="absolute animate-particle-drift rounded-full bg-accent-400"
          style={
            {
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              boxShadow: '0 0 6px 1px rgba(241, 215, 39, 0.45)',
              animationDuration: `${p.duration}s`,
              animationDelay: `${p.delay}s`,
              '--drift-x': `${p.driftX}px`,
              '--particle-opacity': p.opacity,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
