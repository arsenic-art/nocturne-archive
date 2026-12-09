import React, { useEffect, useRef } from 'react';
import { useDeviceTier } from '@/hooks/useDeviceTier';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  gold: boolean;
  alpha: number;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  alpha: number;
}

/**
 * Interactive background canvas:
 * - Drifting gold & indigo motes that gently swirl away from cursor/finger wake
 * - Delicate constellation filaments connecting motes near the pointer
 * - Subtle expanding gold ripple when clicking anywhere
 */
export const InteractiveCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();
  const { isMobile, isLowEnd } = useDeviceTier();

  useEffect(() => {
    if (reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let vw = window.innerWidth;
    let vh = window.innerHeight;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      vw = window.innerWidth;
      vh = window.innerHeight;
      canvas.width = Math.floor(vw * dpr);
      canvas.height = Math.floor(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const count = isMobile || isLowEnd ? 18 : 42;
    const motes: Mote[] = Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * vw,
      y: Math.random() * vh,
      vx: (Math.random() - 0.5) * 14,
      vy: -6 - Math.random() * 14,
      r: 1.1 + (idx % 3) * 0.65,
      gold: idx % 3 !== 0,
      alpha: 0.22 + Math.random() * 0.42,
    }));

    const ripples: Ripple[] = [];
    const pointer = { x: -9999, y: -9999, active: false };

    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };

    const onDown = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      ripples.push({ x: e.clientX, y: e.clientY, radius: 4, alpha: 0.42 });
      if (ripples.length > 6) ripples.shift();
    };

    const onLeave = () => {
      pointer.active = false;
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    let paused = document.hidden;
    const onVisibility = () => {
      paused = document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibility);

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      if (paused) {
        last = now;
        return;
      }

      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      ctx.clearRect(0, 0, vw, vh);

      // Update & draw motes
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        if (pointer.active) {
          const dx = m.x - pointer.x;
          const dy = m.y - pointer.y;
          const d = Math.hypot(dx, dy);
          if (d < 130 && d > 1) {
            const force = ((130 - d) / 130) * 58 * dt;
            m.vx += (dx / d) * force;
            m.vy += (dy / d) * force;
          }
        }

        // Gentle damping back to base drift
        m.vx *= 0.985;
        m.vy = m.vy * 0.985 - 0.14;

        m.x += m.vx * dt;
        m.y += m.vy * dt;

        if (m.y < -12) m.y = vh + 12;
        if (m.y > vh + 12) m.y = -12;
        if (m.x < -12) m.x = vw + 12;
        if (m.x > vw + 12) m.x = -12;

        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = m.gold
          ? `rgba(208, 172, 108, ${m.alpha})`
          : `rgba(148, 174, 224, ${m.alpha * 0.85})`;
        ctx.fill();

        // Subtle constellation lines near cursor on desktop
        if (pointer.active && !isMobile) {
          const pd = Math.hypot(m.x - pointer.x, m.y - pointer.y);
          if (pd < 185) {
            ctx.beginPath();
            ctx.moveTo(m.x, m.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.strokeStyle = `rgba(200, 164, 107, ${((1 - pd / 185) * 0.14).toFixed(3)})`;
            ctx.lineWidth = 0.7;
            ctx.stroke();

            for (let j = i + 1; j < motes.length; j++) {
              const other = motes[j];
              const md = Math.hypot(m.x - other.x, m.y - other.y);
              if (md < 95) {
                ctx.beginPath();
                ctx.moveTo(m.x, m.y);
                ctx.lineTo(other.x, other.y);
                ctx.strokeStyle = `rgba(145, 172, 225, ${((1 - md / 95) * 0.12).toFixed(3)})`;
                ctx.lineWidth = 0.6;
                ctx.stroke();
              }
            }
          }
        }
      }

      // Draw expanding click ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rip = ripples[i];
        rip.radius += 135 * dt;
        rip.alpha -= 0.75 * dt;
        if (rip.alpha <= 0) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(rip.x, rip.y, rip.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(200, 164, 107, ${rip.alpha.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      document.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [reducedMotion, isMobile, isLowEnd]);

  if (reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[3]"
    />
  );
};
