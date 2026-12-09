import React, { useEffect, useRef, useState } from 'react';
import {
  FeatherSprite,
  RavenActionState,
  RavenDepth,
  RavenSprite,
} from './RavenSprite';
import { useRavens } from './RavenContext';
import { useDeviceTier } from '@/hooks/useDeviceTier';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface RavenEntity {
  id: number;
  depth: RavenDepth;
  sizePx: number;
  opacity: number;
  state: RavenActionState;
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetX: number;
  targetY: number;
  maxSpeed: number;
  wingPhase: number;
  wingSpeed: number;
  phaseTimer: number;
  perchUntil: number;
  perchId: string | null;
  facingLeft: boolean;
  flipCooldown: number;
  bankAngle: number;
  headTurnDeg: number;
  tailBobDeg: number;
  ruffleAmount: number;
  idleClock: number;
}

interface DriftingFeather {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  swayPhase: number;
  life: number;
  maxLife: number;
  size: number;
}

interface PerchCandidate {
  id: string;
  x: number;
  y: number;
  kind: string;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function getActiveExclusionRects(): {
  poem: DOMRect | null;
  rail: DOMRect | null;
} {
  const poemNode = document.querySelector<HTMLElement>('[data-poem-active-stage="true"]');
  const railNode = document.querySelector<HTMLElement>('[data-action-rail="true"]');
  const poem = poemNode?.getBoundingClientRect() ?? null;
  const rail = railNode?.getBoundingClientRect() ?? null;
  return {
    poem: poem && poem.width > 0 ? poem : null,
    rail: rail && rail.width > 0 ? rail : null,
  };
}

function isNearRect(cx: number, cy: number, rect: DOMRect | null, pad: number): boolean {
  if (!rect) return false;
  return (
    cx > rect.left - pad &&
    cx < rect.right + pad &&
    cy > rect.top - pad &&
    cy < rect.bottom + pad
  );
}

function findPerchCandidates(
  vw: number,
  vh: number,
  sizePx: number,
): PerchCandidate[] {
  const nodes = Array.from(
    document.querySelectorAll<HTMLElement>('[data-raven-perch]'),
  );
  const aspectH = sizePx * 0.7;
  const results: PerchCandidate[] = [];

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    const rect = node.getBoundingClientRect();
    if (
      rect.width > 0 &&
      rect.top > 56 &&
      rect.top < vh - 90 &&
      rect.left > 12 &&
      rect.right < vw - 12
    ) {
      results.push({
        id: node.dataset.ravenPerchId || `perch-${i}`,
        // Align raven claws (viewBox y=95/126 = ~0.75) directly onto top edge of frame/branch/rail
        x: rect.left + rect.width / 2 - sizePx * 0.5,
        y: Math.max(48, rect.top - aspectH * 0.75),
        kind: node.dataset.ravenPerch || 'frame-corner',
      });
    }
  }
  // Prefer frame-corner & action-rail perches so ravens visibly rest atop the poem frame
  return results.sort((a, b) => {
    const score = (k: string) => (k === 'frame-corner' ? 0 : k === 'action-rail' ? 1 : 2);
    return score(a.kind) - score(b.kind);
  });
}

function pickSteerTarget(
  vw: number,
  vh: number,
  avoidCenter: boolean,
  exclusion: DOMRect | null,
): { x: number; y: number } {
  if (!avoidCenter) {
    if (Math.random() < 0.48) {
      return {
        x: vw * (0.48 + Math.random() * 0.42),
        y: 72 + Math.random() * (vh * 0.42),
      };
    }
    return {
      x: 40 + Math.random() * Math.max(120, vw - 160),
      y: 70 + Math.random() * Math.max(160, vh * 0.6),
    };
  }

  if (vw >= 768) {
    const poemLeft = exclusion ? exclusion.left - 135 : vw * 0.3;
    const poemRight = exclusion ? exclusion.right + 85 : vw * 0.7;
    const useLeft = Math.random() < 0.5;
    if (useLeft && poemLeft > 80) {
      return {
        x: 24 + Math.random() * Math.max(40, poemLeft - 115),
        y: 76 + Math.random() * Math.max(180, vh * 0.66),
      };
    }
    return {
      x: clamp(poemRight + Math.random() * Math.max(60, vw - poemRight - 140), vw * 0.66, vw - 140),
      y: 76 + Math.random() * Math.max(180, vh * 0.66),
    };
  }

  return {
    x: 18 + Math.random() * Math.max(80, vw - 150),
    y: 56 + Math.random() * 44,
  };
}

function makeSize(depth: RavenDepth, isMobile: boolean): number {
  if (depth === 'near') return isMobile ? 116 : 132 + Math.random() * 32;
  if (depth === 'mid') return isMobile ? 76 : 82 + Math.random() * 20;
  return 40 + Math.random() * 14;
}

/**
 * Steering-based multi-depth raven engine:
 * - Far atmospheric ravens sit behind (z-[5]); mid/near ravens sit above
 *   the poem frame (z-[36]) so the frame never slices/obstructs them, while
 *   steering cleanly around the poem text body.
 * - Mid ravens periodically swoop in and rest right atop the poem frame's
 *   top corners or action rail for several seconds before taking off.
 */
export const RavenLayer: React.FC = () => {
  const reducedMotion = useReducedMotion();
  const { isMobile, isLowEnd } = useDeviceTier();
  const { directiveEvent, avoidCenterColumn } = useRavens();

  const [ravens, setRavens] = useState<RavenEntity[]>([]);
  const [feathers, setFeathers] = useState<DriftingFeather[]>([]);

  const ravensRef = useRef<RavenEntity[]>([]);
  const feathersRef = useRef<DriftingFeather[]>([]);
  const featherIdRef = useRef(0);
  const nextFramePerchCheckRef = useRef(0);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -9999,
    y: -9999,
    active: false,
  });
  const avoidRef = useRef(avoidCenterColumn);
  avoidRef.current = avoidCenterColumn;

  const spawnFeathers = (cx: number, cy: number, count: number) => {
    const created: DriftingFeather[] = Array.from({ length: count }, () => {
      featherIdRef.current += 1;
      return {
        id: featherIdRef.current,
        x: cx + (Math.random() - 0.5) * 28,
        y: cy + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 42,
        vy: 38 + Math.random() * 34,
        rot: Math.random() * 360,
        vRot: (Math.random() - 0.5) * 85,
        swayPhase: Math.random() * Math.PI * 2,
        life: 0,
        maxLife: 2.6 + Math.random() * 1.4,
        size: 18 + Math.random() * 8,
      };
    });
    feathersRef.current = [...feathersRef.current.slice(-18), ...created];
  };

  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') return;

    const onPointerMove = (e: PointerEvent) => {
      pointerRef.current = { x: e.clientX, y: e.clientY, active: true };
    };

    const onPointerDown = (e: PointerEvent) => {
      const px = e.clientX;
      const py = e.clientY;
      pointerRef.current = { x: px, y: py, active: true };

      let startled = false;
      ravensRef.current = ravensRef.current.map((r) => {
        const cx = r.x + r.sizePx * 0.5;
        const cy = r.y + r.sizePx * 0.35;
        const dist = Math.hypot(cx - px, cy - py);
        if (dist < Math.max(92, r.sizePx * 0.72)) {
          startled = true;
          spawnFeathers(cx, cy, 3);
          const dx = cx - px || (r.id % 2 === 0 ? 1 : -1);
          const dy = -Math.abs(cy - py) - 65;
          const len = Math.hypot(dx, dy) || 1;
          const speed = r.maxSpeed * 1.45;
          const vx = (dx / len) * speed;
          return {
            ...r,
            state: 'takeoff',
            perchId: null,
            vx,
            vy: (dy / len) * speed,
            facingLeft: vx < 0,
            flipCooldown: 0.7,
            phaseTimer: 1.5,
            targetX: clamp(cx + (dx / len) * 300, 30, window.innerWidth - 120),
            targetY: clamp(cy - 160, 58, window.innerHeight * 0.65),
          };
        }
        return r;
      });

      if (startled) {
        setFeathers([...feathersRef.current]);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const compact = isMobile || isLowEnd;

    const specs: Array<{ depth: RavenDepth; startPerched: boolean }> = compact
      ? [
          { depth: 'far', startPerched: false },
          { depth: 'near', startPerched: false },
          { depth: 'mid', startPerched: true },
        ]
      : [
          { depth: 'far', startPerched: false },
          { depth: 'mid', startPerched: false },
          { depth: 'mid', startPerched: false },
          { depth: 'near', startPerched: false },
          { depth: 'mid', startPerched: true },
          { depth: 'mid', startPerched: true },
        ];

    const { poem: exclusion } = getActiveExclusionRects();

    const initial: RavenEntity[] = specs.map((spec, idx) => {
      const sizePx = makeSize(spec.depth, compact);
      const perches = findPerchCandidates(vw, vh, sizePx);
      const target = pickSteerTarget(vw, vh, avoidRef.current, exclusion);
      const startX =
        idx % 2 === 0
          ? 20 + Math.random() * (vw * 0.25)
          : vw * (0.68 + Math.random() * 0.24);
      const startY = 80 + Math.random() * (vh * 0.45);

      const chosenPerch =
        spec.startPerched && perches.length > 0
          ? perches[idx % perches.length]
          : null;

      const maxSpeed =
        spec.depth === 'near' ? 150 : spec.depth === 'mid' ? 124 : 84;
      const angle = Math.atan2(target.y - startY, target.x - startX);
      const initVx = chosenPerch ? 0 : Math.cos(angle) * maxSpeed * 0.78;
      const initVy = chosenPerch ? 0 : Math.sin(angle) * maxSpeed * 0.78;

      return {
        id: idx,
        depth: spec.depth,
        sizePx,
        opacity: spec.depth === 'far' ? 0.56 : spec.depth === 'mid' ? 0.88 : 0.94,
        state: chosenPerch ? 'perch' : idx % 3 === 1 ? 'glide' : 'patrol',
        x: chosenPerch ? chosenPerch.x : startX,
        y: chosenPerch ? chosenPerch.y : startY,
        vx: initVx,
        vy: initVy,
        targetX: target.x,
        targetY: target.y,
        maxSpeed,
        wingPhase: Math.random() * Math.PI * 2,
        wingSpeed: spec.depth === 'far' ? 5.6 : spec.depth === 'mid' ? 6.8 : 7.4,
        phaseTimer: 1.5 + Math.random() * 2.2,
        perchUntil: chosenPerch ? performance.now() + 5000 + Math.random() * 3500 : 0,
        perchId: chosenPerch ? chosenPerch.id : null,
        facingLeft: chosenPerch ? chosenPerch.x > vw * 0.5 : initVx < 0,
        flipCooldown: 0,
        bankAngle: 0,
        headTurnDeg: 0,
        tailBobDeg: 0,
        ruffleAmount: 0,
        idleClock: Math.random() * 10,
      };
    });

    ravensRef.current = initial;
    setRavens(initial);

    let rafId = 0;
    let last = performance.now();
    let paused = document.hidden;

    const onVisibility = () => {
      paused = document.hidden;
      if (!paused) last = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (paused) return;

      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;

      const curVw = window.innerWidth;
      const curVh = window.innerHeight;
      const ptr = pointerRef.current;
      const { poem: exclusionRect, rail: railRect } = avoidRef.current
        ? getActiveExclusionRects()
        : { poem: null, rail: null };

      const occupiedPerches = new Set(
        ravensRef.current.map((r) => r.perchId).filter(Boolean),
      );

      // Periodically dispatch an unperched mid raven to rest on top of the poem frame
      const anyPerched = ravensRef.current.some(
        (r) => r.state === 'perch' || r.state === 'landing',
      );
      let dispatchPerchNow = false;
      if (!anyPerched && now > nextFramePerchCheckRef.current) {
        nextFramePerchCheckRef.current = now + 4500;
        dispatchPerchNow = true;
      }

      ravensRef.current = ravensRef.current.map((r) => {
        if (r.state === 'perch') {
          if (now < r.perchUntil) {
            const ic = r.idleClock + dt;
            const headCycle = Math.sin(ic * 1.15);
            const headTurnDeg =
              Math.abs(headCycle) > 0.76 ? Math.sign(headCycle) * 10 : headCycle * 3.5;
            const tailBobDeg = Math.sin(ic * 2.2) * 3;
            const ruffleAmount =
              Math.sin(ic * 0.7) > 0.94 ? Math.abs(Math.sin(ic * 16)) : 0;
            return {
              ...r,
              idleClock: ic,
              headTurnDeg,
              tailBobDeg,
              ruffleAmount,
            };
          }

          const nextTarget = pickSteerTarget(curVw, curVh, avoidRef.current, exclusionRect);
          const dir = nextTarget.x >= r.x ? 1 : -1;
          return {
            ...r,
            state: 'takeoff',
            perchId: null,
            headTurnDeg: 0,
            tailBobDeg: 0,
            ruffleAmount: 0,
            vx: dir * r.maxSpeed * 0.72,
            vy: -r.maxSpeed * 0.8,
            targetX: nextTarget.x,
            targetY: nextTarget.y,
            phaseTimer: 1.2,
            facingLeft: dir < 0,
            flipCooldown: 0.7,
          };
        }

        // Send one mid raven to land smoothly on top of the poem frame / branch
        if (dispatchPerchNow && r.depth === 'mid') {
          const avail = findPerchCandidates(curVw, curVh, r.sizePx).filter(
            (p) => !occupiedPerches.has(p.id),
          );
          if (avail.length > 0) {
            dispatchPerchNow = false;
            const chosen = avail[0];
            occupiedPerches.add(chosen.id);
            return {
              ...r,
              state: 'landing',
              perchId: chosen.id,
              targetX: chosen.x,
              targetY: chosen.y,
            };
          }
        }

        const cx = r.x + r.sizePx * 0.5;
        const cy = r.y + r.sizePx * 0.35;
        let dx = r.targetX - r.x;
        let dy = r.targetY - r.y;
        let distToTarget = Math.hypot(dx, dy);

        if (distToTarget < 34) {
          if (r.state === 'landing') {
            return {
              ...r,
              state: 'perch',
              x: r.targetX,
              y: r.targetY,
              vx: 0,
              vy: 0,
              bankAngle: 0,
              facingLeft: r.targetX > curVw * 0.5,
              perchUntil: now + 5200 + Math.random() * 4200,
            };
          }

          if (r.depth === 'mid' && Math.random() < 0.45) {
            const avail = findPerchCandidates(curVw, curVh, r.sizePx).filter(
              (p) => !occupiedPerches.has(p.id),
            );
            if (avail.length > 0) {
              const chosen = avail[Math.floor(Math.random() * avail.length)];
              occupiedPerches.add(chosen.id);
              return {
                ...r,
                state: 'landing',
                perchId: chosen.id,
                targetX: chosen.x,
                targetY: chosen.y,
              };
            }
          }

          const fresh = pickSteerTarget(curVw, curVh, avoidRef.current, exclusionRect);
          dx = fresh.x - r.x;
          dy = fresh.y - r.y;
          distToTarget = Math.hypot(dx, dy) || 1;
          r = { ...r, targetX: fresh.x, targetY: fresh.y };
        }

        const speedGoal =
          r.state === 'takeoff'
            ? r.maxSpeed * 1.2
            : r.state === 'landing'
              ? clamp(distToTarget * 1.15, 48, r.maxSpeed * 0.88)
              : r.state === 'glide'
                ? r.maxSpeed * 0.82
                : r.maxSpeed;

        let desiredVx = (dx / (distToTarget || 1)) * speedGoal;
        let desiredVy = (dy / (distToTarget || 1)) * speedGoal;

        if (ptr.active && r.state !== 'landing') {
          const pdx = cx - ptr.x;
          const pdy = cy - ptr.y;
          const pDist = Math.hypot(pdx, pdy);
          if (pDist < 140 && pDist > 1) {
            const push = ((140 - pDist) / 140) * r.maxSpeed * 1.3;
            desiredVx += (pdx / pDist) * push;
            desiredVy += (pdy / pDist) * push;
          }
        }

        // Strict exclusion around both poem card and action rail buttons
        if (r.state !== 'landing') {
          const hitPoem = isNearRect(cx, cy, exclusionRect, 58);
          const hitRail = isNearRect(cx, cy, railRect, 48);

          if (hitPoem || hitRail) {
            const targetRect = hitRail ? railRect! : exclusionRect!;
            const midX = (targetRect.left + targetRect.right) * 0.5;
            const pushDir = cx < midX ? -1 : 1;
            desiredVx = pushDir * r.maxSpeed * 1.6;
            desiredVy = -r.maxSpeed * 0.4;
          }
        }

        // Smooth fade if a raven passes near poem text or action rail buttons
        const baseOpacity =
          r.depth === 'far' ? 0.56 : r.depth === 'mid' ? 0.88 : 0.94;
        const hiddenByAvoidance =
          r.state !== 'landing' &&
          (isNearRect(cx, cy, exclusionRect, 34) || isNearRect(cx, cy, railRect, 28));
        const targetOpacity = hiddenByAvoidance ? 0.1 : baseOpacity;
        const nextOpacity = r.opacity + (targetOpacity - r.opacity) * Math.min(1, dt * 8);

        const steerRate = r.state === 'takeoff' ? 4.8 : 2.8;
        const nextVx = r.vx + (desiredVx - r.vx) * Math.min(1, dt * steerRate);
        const nextVy = r.vy + (desiredVy - r.vy) * Math.min(1, dt * steerRate);

        const nextCooldown = Math.max(0, r.flipCooldown - dt);
        let nextFacingLeft = r.facingLeft;
        let updatedCooldown = nextCooldown;
        if (nextCooldown <= 0 && Math.abs(nextVx) > 36) {
          const wantLeft = nextVx < 0;
          if (wantLeft !== r.facingLeft) {
            nextFacingLeft = wantLeft;
            updatedCooldown = 0.65;
          }
        }

        const targetBank = clamp((nextVy / r.maxSpeed) * 14, -18, 18);
        const nextBank = r.bankAngle + (targetBank - r.bankAngle) * Math.min(1, dt * 5);

        let nextState = r.state;
        let nextPhaseTimer = r.phaseTimer - dt;
        if (nextPhaseTimer <= 0 && r.state !== 'landing') {
          if (r.state === 'takeoff' || r.state === 'glide') {
            nextState = 'patrol';
            nextPhaseTimer = 1.6 + Math.random() * 1.6;
          } else if (r.state === 'patrol') {
            nextState = 'glide';
            nextPhaseTimer = 1.8 + Math.random() * 2.0;
          }
        }

        const flapRate =
          nextState === 'takeoff'
            ? r.wingSpeed * 1.25
            : nextState === 'glide'
              ? 0.25
              : r.wingSpeed;

        return {
          ...r,
          opacity: nextOpacity,
          state: nextState,
          phaseTimer: nextPhaseTimer,
          x: r.x + nextVx * dt,
          y: r.y + nextVy * dt,
          vx: nextVx,
          vy: nextVy,
          wingPhase: r.wingPhase + dt * flapRate,
          facingLeft: nextFacingLeft,
          flipCooldown: updatedCooldown,
          bankAngle: nextBank,
        };
      });

      if (feathersRef.current.length > 0) {
        feathersRef.current = feathersRef.current
          .map((f) => {
            const nextLife = f.life + dt;
            const swayX = Math.sin(f.swayPhase + nextLife * 3.4) * 26;
            return {
              ...f,
              life: nextLife,
              x: f.x + (f.vx * 0.4 + swayX) * dt,
              y: f.y + f.vy * dt,
              rot: f.rot + f.vRot * dt,
            };
          })
          .filter((f) => f.life < f.maxLife);
        setFeathers(feathersRef.current);
      }

      setRavens(ravensRef.current);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [reducedMotion, isMobile, isLowEnd]);

  useEffect(() => {
    if (!directiveEvent || reducedMotion || typeof window === 'undefined') return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    if (directiveEvent.type === 'like') {
      spawnFeathers(directiveEvent.originX, directiveEvent.originY, 5);
      let swept = false;
      ravensRef.current = ravensRef.current.map((r) => {
        if (!swept && r.depth !== 'near' && r.state !== 'perch') {
          swept = true;
          const goRight = r.x < vw * 0.5;
          return {
            ...r,
            state: 'patrol',
            phaseTimer: 2.2,
            targetX: goRight ? vw * 0.9 : vw * 0.1,
            targetY: 70 + Math.random() * 45,
            vx: (goRight ? 1 : -1) * r.maxSpeed * 1.2,
            facingLeft: !goRight,
            flipCooldown: 0.7,
          };
        }
        return r;
      });
      setFeathers([...feathersRef.current]);
      return;
    }

    if (directiveEvent.type === 'scroll-cross') {
      const dir = directiveEvent.direction ?? 1;
      nextFramePerchCheckRef.current = performance.now() + 2600;
      let crossed = 0;
      ravensRef.current = ravensRef.current.map((r) => {
        if (r.state === 'perch') {
          const awayX = r.x < vw * 0.5 ? vw * 0.15 : vw * 0.85;
          const vx = (awayX > r.x ? 1 : -1) * r.maxSpeed * 0.9;
          return {
            ...r,
            state: 'takeoff',
            perchId: null,
            vx,
            vy: -r.maxSpeed * 0.75,
            facingLeft: vx < 0,
            flipCooldown: 0.7,
            targetX: awayX,
            targetY: 85,
            phaseTimer: 1.5,
          };
        }

        if (crossed < 2) {
          crossed += 1;
          const goRight = crossed === 1;
          const vx = (goRight ? 1 : -1) * r.maxSpeed * 1.15;
          return {
            ...r,
            state: 'patrol',
            phaseTimer: 1.8,
            targetX: goRight ? vw * 0.88 : vw * 0.12,
            targetY: clamp(dir > 0 ? 78 : vh * 0.72, 68, vh - 120),
            vx,
            vy: dir * r.maxSpeed * 0.45,
            facingLeft: vx < 0,
            flipCooldown: 0.7,
          };
        }
        return r;
      });
      return;
    }

    ravensRef.current = ravensRef.current.map((r) => {
      if (r.state === 'perch') {
        const escapeX = r.x < vw * 0.5 ? vw * 0.12 : vw * 0.88;
        const vx = (escapeX > r.x ? 1 : -1) * r.maxSpeed;
        return {
          ...r,
          state: 'takeoff',
          perchId: null,
          vx,
          vy: -r.maxSpeed * 0.9,
          facingLeft: vx < 0,
          flipCooldown: 0.7,
          targetX: escapeX,
          targetY: 85,
          phaseTimer: 1.4,
        };
      }
      return r;
    });
  }, [directiveEvent, reducedMotion]);

  if (reducedMotion) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[32] overflow-hidden"
      >
        <div className="absolute top-20 left-5 opacity-60">
          <RavenSprite
            wingPhase={0}
            state="perch"
            depth="mid"
            facingLeft={false}
            bankAngle={0}
            sizePx={92}
          />
        </div>
        <div className="absolute top-24 right-6 opacity-85">
          <RavenSprite
            wingPhase={0}
            state="perch"
            depth="near"
            facingLeft
            bankAngle={0}
            sizePx={128}
          />
        </div>
      </div>
    );
  }

  const farRavens = ravens.filter((r) => r.depth === 'far');
  const activeRavens = ravens.filter((r) => r.depth !== 'far' && r.state !== 'perch');
  const perchedRavens = ravens.filter((r) => r.state === 'perch');

  return (
    <>
      {/* Distant blurred background silhouettes */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[5] overflow-hidden"
      >
        {farRavens.map((r) => (
          <div
            key={r.id}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              opacity: r.opacity,
              filter: 'blur(1.5px)',
              transform: `translate3d(${r.x.toFixed(1)}px, ${r.y.toFixed(1)}px, 0)`,
              willChange: 'transform, opacity',
            }}
          >
            <RavenSprite
              wingPhase={r.wingPhase}
              state={r.state}
              depth={r.depth}
              facingLeft={r.facingLeft}
              bankAngle={r.bankAngle}
              sizePx={r.sizePx}
            />
          </div>
        ))}
      </div>

      {/* Mid & near flying ravens stay behind the poem card and action rail (z-[8] < main z-10)
          and smoothly fade/steer away so they never pass over poem text or buttons */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[8] overflow-hidden"
      >
        {activeRavens.map((r) => (
          <div
            key={r.id}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              opacity: r.opacity,
              transform: `translate3d(${r.x.toFixed(1)}px, ${r.y.toFixed(1)}px, 0)`,
              willChange: 'transform, opacity',
            }}
          >
            <RavenSprite
              wingPhase={r.wingPhase}
              state={r.state}
              depth={r.depth}
              facingLeft={r.facingLeft}
              bankAngle={r.bankAngle}
              sizePx={r.sizePx}
              headTurnDeg={r.headTurnDeg}
              tailBobDeg={r.tailBobDeg}
              ruffleAmount={r.ruffleAmount}
            />
          </div>
        ))}
      </div>

      {/* Perched ravens resting atop frame corners / branches / action rail + drifting feathers */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[38] overflow-hidden"
      >
        {perchedRavens.map((r) => (
          <div
            key={r.id}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              opacity: r.opacity,
              transform: `translate3d(${r.x.toFixed(1)}px, ${r.y.toFixed(1)}px, 0)`,
              willChange: 'transform, opacity',
            }}
          >
            <RavenSprite
              wingPhase={r.wingPhase}
              state={r.state}
              depth={r.depth}
              facingLeft={r.facingLeft}
              bankAngle={r.bankAngle}
              sizePx={r.sizePx}
              headTurnDeg={r.headTurnDeg}
              tailBobDeg={r.tailBobDeg}
              ruffleAmount={r.ruffleAmount}
            />
          </div>
        ))}

        {feathers.map((f) => {
          const alpha = 1 - Math.pow(f.life / f.maxLife, 2);
          return (
            <div
              key={f.id}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                opacity: alpha,
                transform: `translate3d(${f.x.toFixed(1)}px, ${f.y.toFixed(1)}px, 0) rotate(${f.rot.toFixed(1)}deg)`,
                willChange: 'transform, opacity',
              }}
            >
              <FeatherSprite size={f.size} />
            </div>
          );
        })}
      </div>
    </>
  );
};
