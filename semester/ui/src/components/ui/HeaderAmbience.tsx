import { useEffect, useRef } from 'react';
import { useSettings } from '../../lib/settingsStore';

/**
 * Restrained top-bar ambient layer: slow drifting green light, soft corner sun-lime
 * bloom under 12% opacity, and at most one small dew drop every ~10s at ~12fps.
 * Disabled completely when reduced-motion is preferred or ambient is Off.
 */
export function HeaderAmbience() {
  const { settings, reducedMotion } = useSettings();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const enabled = !reducedMotion && settings.ambient === 'subtle';

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastDraw = 0;
    const startTime = performance.now();

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = Math.max(300, Math.floor(parent.clientWidth));
      canvas.height = Math.max(56, Math.floor(parent.clientHeight));
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = (now: number) => {
      rafId = window.requestAnimationFrame(draw);
      if (document.hidden) return;
      // Cap rendering around 12 fps (~80ms)
      if (now - lastDraw < 80) return;
      lastDraw = now;

      const w = canvas.width;
      const h = canvas.height;
      const elapsed = (now - startTime) / 1000;

      ctx.clearRect(0, 0, w, h);

      // Slow drifting soft emerald light band
      const driftX = w * (0.3 + 0.4 * (0.5 + 0.5 * Math.sin(elapsed * 0.14)));
      const g1 = ctx.createRadialGradient(driftX, h * 0.4, 12, driftX, h * 0.4, w * 0.35);
      g1.addColorStop(0, 'rgba(23, 174, 120, 0.16)');
      g1.addColorStop(1, 'rgba(23, 174, 120, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);

      // Subtle sun-lime corner bloom under 12% opacity
      const g2 = ctx.createRadialGradient(w * 0.96, 0, 4, w * 0.96, 0, Math.min(260, w * 0.22));
      g2.addColorStop(0, 'rgba(201, 243, 90, 0.10)');
      g2.addColorStop(1, 'rgba(201, 243, 90, 0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);

      // Single dew drop forming and slipping once every 10 seconds
      const cycle = elapsed % 10;
      if (cycle < 3.4) {
        const p = cycle / 3.4;
        const dropX = w * 0.18;
        const dropY = 6 + p * (h - 10);
        const alpha = Math.sin(p * Math.PI) * 0.55;
        ctx.beginPath();
        ctx.arc(dropX, dropY, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(127, 240, 220, ${alpha.toFixed(3)})`;
        ctx.fill();
      }
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 1,
      }}
    />
  );
}
