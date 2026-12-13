import { useEffect, useRef } from 'react';
import { useSettings } from '../lib/settingsStore';
import { sharedLight } from './SharedLightContext';

/**
 * Faint 12fps light drift + single quiet dew bead in the solid green-900 top bar.
 * Stays clear of readout text and pauses when hidden or idle.
 */
export function CommandBarLight() {
  const { settings, reducedMotion } = useSettings();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const enabled = settings.ambient !== 'off';

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastDraw = 0;
    let visible = true;
    const start = performance.now();

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(([entry]) => {
            visible = Boolean(entry?.isIntersecting);
          })
        : null;
    observer?.observe(canvas);

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(240, Math.floor(parent.clientWidth * dpr));
      canvas.height = Math.max(56, Math.floor(parent.clientHeight * dpr));
    };
    resize();
    window.addEventListener('resize', resize);

    const paintFrame = (elapsedSec: number) => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const drift = Math.sin((elapsedSec / 18) * Math.PI * 2) * (w * 0.04);
      const cx = w * 0.22 + drift;
      const g = ctx.createRadialGradient(cx, 0, 4, cx, 0, w * 0.26);
      g.addColorStop(0, 'rgba(70, 201, 138, 0.14)');
      g.addColorStop(0.6, 'rgba(255, 214, 107, 0.05)');
      g.addColorStop(1, 'rgba(12, 58, 43, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      if (!reducedMotion) {
        const cycle = elapsedSec % 12;
        if (cycle < 3.8) {
          const p = cycle / 3.8;
          const x = w * 0.14;
          const y = 6 + p * (h - 10);
          const alpha = Math.sin(p * Math.PI) * 0.45;
          const r = (1.5 + Math.sin(p * Math.PI) * 0.7) * Math.min(2, window.devicePixelRatio || 1);
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(191, 235, 211, ${alpha.toFixed(3)})`;
          ctx.fill();
        }
      }
    };

    const initTimer = window.setTimeout(() => {
      paintFrame(0);
      if (reducedMotion) return;
      const loop = (now: number) => {
        rafId = window.requestAnimationFrame(loop);
        if (!visible || document.hidden || sharedLight.isIdle()) return;
        if (now - lastDraw < 85) return;
        lastDraw = now;
        paintFrame((now - start) / 1000);
      };
      rafId = window.requestAnimationFrame(loop);
    }, 80);

    return () => {
      window.clearTimeout(initTimer);
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      observer?.disconnect();
    };
  }, [enabled, reducedMotion]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        display: 'block',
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
