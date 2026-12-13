import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useSettings } from '../lib/settingsStore';
import { sharedLight } from './SharedLightContext';

const DROPS = [
  { xFrac: 0.14, phase: 0.6, dur: 10.6 },
  { xFrac: 0.48, phase: 4.1, dur: 12.2 },
  { xFrac: 0.82, phase: 7.2, dur: 11.4 },
];

/**
 * Calm dew-fall allowed ONLY on /help, /settings, and /404.
 * Operations and Rulebook work surfaces stay completely calm.
 */
export function HelpDewBackdrop() {
  const { settings, reducedMotion } = useSettings();
  const { pathname } = useLocation();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const isDecorative = pathname === '/help' || pathname === '/settings' || pathname === '/404';
  const enabled = isDecorative && settings.ambient !== 'off' && !reducedMotion;

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastDraw = 0;
    const start = performance.now();

    const initTimer = window.setTimeout(() => {
      const loop = (now: number) => {
        rafId = window.requestAnimationFrame(loop);
        if (document.hidden || sharedLight.isIdle()) return;
        if (now - lastDraw < 90) return;
        lastDraw = now;

        const w = canvas.width;
        const h = canvas.height;
        const elapsed = (now - start) / 1000;
        ctx.clearRect(0, 0, w, h);

        for (const d of DROPS) {
          const p = ((elapsed + d.phase) % d.dur) / d.dur;
          const x = w * d.xFrac;
          const y = 70 + p * (h - 110);
          const alpha = Math.sin(p * Math.PI) * 0.11;
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(23, 164, 104, ${alpha.toFixed(3)})`;
          ctx.fill();
        }
      };
      rafId = window.requestAnimationFrame(loop);
    }, 120);

    return () => {
      window.clearTimeout(initTimer);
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
        display: 'block',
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
