import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useSettings } from '../../lib/settingsStore';

interface Drop {
  xFrac: number;
  phaseOffset: number;
  duration: number;
}

const DROPS: readonly Drop[] = [
  { xFrac: 0.14, phaseOffset: 0.5, duration: 9.2 },
  { xFrac: 0.42, phaseOffset: 3.8, duration: 11.4 },
  { xFrac: 0.71, phaseOffset: 6.1, duration: 10.1 },
  { xFrac: 0.89, phaseOffset: 2.0, duration: 12.0 },
];

/**
 * Optional background dew-fall canvas behind cards (<= 4 drops, ~12fps).
 * Default Off on Operations/Policy Editor; pauses when tab is hidden or user idle for 60s.
 */
export function DewAmbience() {
  const { settings, reducedMotion } = useSettings();
  const { pathname } = useLocation();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const isWorkSurface = pathname === '/operations' || pathname === '/policy' || pathname === '/fleet';
  const enabled = !reducedMotion && settings.ambient === 'subtle' && !isWorkSurface;

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lastActivity = Date.now();
    const markActive = () => {
      lastActivity = Date.now();
    };
    window.addEventListener('pointermove', markActive, { passive: true });
    window.addEventListener('keydown', markActive, { passive: true });

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastDraw = 0;
    const start = performance.now();

    const frame = (now: number) => {
      rafId = window.requestAnimationFrame(frame);
      if (document.hidden || Date.now() - lastActivity > 60_000) return;
      if (now - lastDraw < 85) return;
      lastDraw = now;

      const w = canvas.width;
      const h = canvas.height;
      const elapsed = (now - start) / 1000;
      ctx.clearRect(0, 0, w, h);

      for (const d of DROPS) {
        const p = ((elapsed + d.phaseOffset) % d.duration) / d.duration;
        const x = w * d.xFrac;
        const y = 70 + p * (h - 110);
        const alpha = Math.sin(p * Math.PI) * 0.12;
        ctx.beginPath();
        ctx.arc(x, y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(15, 138, 95, ${alpha.toFixed(3)})`;
        ctx.fill();
      }
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', markActive);
      window.removeEventListener('keydown', markActive);
      window.removeEventListener('resize', resize);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    />
  );
}
