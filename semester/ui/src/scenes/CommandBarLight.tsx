import { useEffect, useRef } from 'react';
import { useSettings } from '../lib/settingsStore';
import { sharedLight } from './SharedLightContext';

/**
 * 12-15fps Command Bar mesh light + ONE subtle dew bead forming and descending
 * every 8-12 seconds cleanly clear of telemetry text. Renders 1 static frame under reduced motion.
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

      const webglTex = sharedLight.renderWebGLPass(w, h, elapsedSec, 0, 0.94, 0.15);
      if (webglTex) {
        ctx.drawImage(webglTex, 0, 0, w, h);
      } else {
        // Canvas 2D fallback
        const g1 = ctx.createRadialGradient(w * 0.94, 0, 4, w * 0.94, 0, w * 0.25);
        g1.addColorStop(0, 'rgba(198, 242, 106, 0.11)');
        g1.addColorStop(1, 'rgba(198, 242, 106, 0)');
        ctx.fillStyle = g1;
        ctx.fillRect(0, 0, w, h);
      }

      if (!reducedMotion) {
        // One small dew bead forming and running gently down every 10s
        const cycle = elapsedSec % 10;
        if (cycle < 3.6) {
          const p = cycle / 3.6;
          const x = w * 0.165;
          const y = 6 + p * (h - 10);
          const alpha = Math.sin(p * Math.PI) * 0.6;
          const radius = (1.6 + Math.sin(p * Math.PI) * 0.9) * Math.min(2, window.devicePixelRatio || 1);
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(111, 227, 210, ${alpha.toFixed(3)})`;
          ctx.fill();
        }
      }
    };

    // Lazy init after first paint
    const initTimer = window.setTimeout(() => {
      paintFrame(0);
      if (reducedMotion) return;

      const loop = (now: number) => {
        rafId = window.requestAnimationFrame(loop);
        if (!visible || document.hidden || sharedLight.isIdle()) return;
        if (now - lastDraw < 75) return; // ~13 fps cap
        lastDraw = now;
        paintFrame((now - start) / 1000);
      };
      rafId = window.requestAnimationFrame(loop);
    }, 60);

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
