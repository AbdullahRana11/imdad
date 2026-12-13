import { useEffect, useRef } from 'react';
import { useSettings } from '../lib/settingsStore';
import { sharedLight } from './SharedLightContext';

const ZONE_UV: Readonly<Record<string, [number, number]>> = {
  RWP: [0.16, 0.52],
  SAD: [0.35, 0.30],
  SAT: [0.35, 0.74],
  CHK: [0.55, 0.52],
  ISB: [0.74, 0.74],
  ISO: [0.87, 0.30],
};

/**
 * Ambient water-caustic shader behind SituationStage (4-7% opacity, 60-120s cycle),
 * plus soft radial vignette, gentle warmth toward selected zone, single pin ripple,
 * and single critical alert swell. Static frame when reduced-motion is preferred.
 */
export function StageCausticLight({
  focusZone,
  pinConfirmToken,
  criticalToken,
}: {
  focusZone: string | null;
  pinConfirmToken: string | null;
  criticalToken: string | null;
}) {
  const { settings, reducedMotion } = useSettings();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rippleStartRef = useRef<number | null>(null);
  const criticalStartRef = useRef<number | null>(null);

  useEffect(() => {
    if (pinConfirmToken) rippleStartRef.current = performance.now();
  }, [pinConfirmToken]);

  useEffect(() => {
    if (criticalToken) criticalStartRef.current = performance.now();
  }, [criticalToken]);

  const enabled = settings.ambient !== 'off';

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const [fx, fy] = (focusZone && ZONE_UV[focusZone]) || [0.45, 0.5];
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
      canvas.width = Math.max(320, Math.floor(parent.clientWidth * dpr));
      canvas.height = Math.max(240, Math.floor(parent.clientHeight * dpr));
    };
    resize();
    window.addEventListener('resize', resize);

    const paintFrame = (now: number) => {
      const w = canvas.width;
      const h = canvas.height;
      const elapsedSec = (now - start) / 1000;
      ctx.clearRect(0, 0, w, h);

      const webglTex = sharedLight.renderWebGLPass(w, h, elapsedSec, 1, fx, fy);
      if (webglTex) {
        ctx.drawImage(webglTex, 0, 0, w, h);
      } else {
        const g = ctx.createRadialGradient(w * fx, h * fy, 10, w * fx, h * fy, w * 0.4);
        g.addColorStop(0, 'rgba(61, 214, 140, 0.07)');
        g.addColorStop(1, 'rgba(61, 214, 140, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      // Single ripple on confirmed pin
      if (!reducedMotion && rippleStartRef.current !== null) {
        const dt = (now - rippleStartRef.current) / 1000;
        if (dt < 0.95) {
          const p = dt / 0.95;
          ctx.beginPath();
          ctx.arc(w * fx, h * fy, 18 + p * 120, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(111, 227, 210, ${(1 - p) * 0.45})`;
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          rippleStartRef.current = null;
        }
      }

      // Single soft critical light swell
      if (!reducedMotion && criticalStartRef.current !== null) {
        const dt = (now - criticalStartRef.current) / 1000;
        if (dt < 1.2) {
          const alpha = Math.sin((dt / 1.2) * Math.PI) * 0.14;
          const cg = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, w * 0.55);
          cg.addColorStop(0, `rgba(226, 67, 47, ${alpha.toFixed(3)})`);
          cg.addColorStop(1, 'rgba(226, 67, 47, 0)');
          ctx.fillStyle = cg;
          ctx.fillRect(0, 0, w, h);
        } else {
          criticalStartRef.current = null;
        }
      }

      // Faint edge vignette keeping labels crisp
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.3, w * 0.5, h * 0.5, w * 0.72);
      vig.addColorStop(0, 'rgba(7, 26, 20, 0)');
      vig.addColorStop(1, 'rgba(7, 26, 20, 0.24)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    };

    const initTimer = window.setTimeout(() => {
      paintFrame(performance.now());
      if (reducedMotion) return;

      const loop = (now: number) => {
        rafId = window.requestAnimationFrame(loop);
        if (!visible || document.hidden || sharedLight.isIdle()) return;
        if (now - lastDraw < 75) return;
        lastDraw = now;
        paintFrame(now);
      };
      rafId = window.requestAnimationFrame(loop);
    }, 80);

    return () => {
      window.clearTimeout(initTimer);
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      observer?.disconnect();
    };
  }, [enabled, reducedMotion, focusZone]);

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
