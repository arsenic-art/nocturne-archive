import React from 'react';

export type RavenActionState =
  | 'patrol'
  | 'glide'
  | 'perch'
  | 'takeoff'
  | 'landing';

export type RavenDepth = 'near' | 'mid' | 'far';

interface RavenSpriteProps {
  wingPhase: number;
  state: RavenActionState;
  depth: RavenDepth;
  facingLeft: boolean;
  bankAngle: number;
  sizePx: number;
  headTurnDeg?: number;
  tailBobDeg?: number;
  ruffleAmount?: number;
}

/**
 * Sleek, coherent corvid silhouette engineered for smooth wing strokes:
 * - Streamlined head, heavy curved beak, thick throat, wedge tail
 * - Coordinated inner-arm + swept slotted-primary wing strokes with phase lag
 *   using bounded angles so wings never fold backward or glitch
 * - Subtle midnight-indigo plumage & antique-gold rim highlight
 */
export const RavenSprite: React.FC<RavenSpriteProps> = ({
  wingPhase,
  state,
  depth,
  facingLeft,
  bankAngle,
  sizePx,
  headTurnDeg = 0,
  tailBobDeg = 0,
  ruffleAmount = 0,
}) => {
  const isPerched = state === 'perch';
  const isGliding = state === 'glide';
  const isLanding = state === 'landing';

  // Smooth, bounded wing stroke:
  // sinWave in [-1..1] -> inner shoulder sweeps -18deg..+14deg, outer tip lags cleanly behind
  const flapAmp = state === 'takeoff' ? 1.12 : isLanding ? 0.92 : 1;
  const s1 = isGliding ? 0.18 : Math.sin(wingPhase) * flapAmp;
  const s2 = isGliding ? 0.08 : Math.sin(wingPhase - 0.72) * flapAmp;

  const nearInnerRot = -4 + s1 * 18;
  const nearInnerScaleY = 0.84 + s1 * 0.22;
  const nearOuterRot = s2 * 15;

  const farInnerRot = -10 + Math.sin(wingPhase + 0.18) * 15 * flapAmp;
  const farInnerScaleY = 0.82 + Math.sin(wingPhase + 0.18) * 0.2;
  const farOuterRot = Math.sin(wingPhase - 0.54) * 13 * flapAmp;

  const bodyBobY = isPerched || isGliding ? 0 : -s1 * 2.2;
  const tailAngle = isPerched ? tailBobDeg : (isGliding ? -3 : -s1 * 5) + tailBobDeg;

  const bodyFill =
    depth === 'near' ? '#080a10' : depth === 'mid' ? '#0d1019' : '#141929';
  const wingFill =
    depth === 'near' ? '#0b0e16' : depth === 'mid' ? '#111522' : '#181f33';
  const rimStroke =
    depth === 'near'
      ? 'rgba(200, 164, 107, 0.36)'
      : depth === 'mid'
        ? 'rgba(148, 174, 224, 0.28)'
        : 'rgba(148, 174, 224, 0.16)';

  const aspectHeight = Math.round(sizePx * 0.7);
  const flipScale = facingLeft ? -1 : 1;

  return (
    <svg
      width={sizePx}
      height={aspectHeight}
      viewBox="0 0 180 126"
      fill="none"
      aria-hidden="true"
      style={{
        overflow: 'visible',
        transform: `scaleX(${flipScale}) rotate(${(bankAngle * flipScale).toFixed(1)}deg)`,
        filter:
          depth === 'near'
            ? 'drop-shadow(0 0 10px rgba(130, 158, 220, 0.22))'
            : depth === 'mid'
              ? 'drop-shadow(0 0 6px rgba(130, 158, 220, 0.14))'
              : 'none',
      }}
    >
      {/* Far Wing (subtle background silhouette in flight) */}
      {!isPerched && (
        <g
          style={{
            transformOrigin: '92px 58px',
            transform: `rotate(${farInnerRot.toFixed(1)}deg) scaleY(${farInnerScaleY.toFixed(2)})`,
          }}
        >
          <path
            d="M93 58 C82 42, 66 32, 48 31 C56 42, 70 51, 86 59 Z"
            fill={wingFill}
            stroke={rimStroke}
            strokeWidth="0.7"
            opacity="0.72"
          />
          <g
            style={{
              transformOrigin: '51px 33px',
              transform: `rotate(${farOuterRot.toFixed(1)}deg)`,
            }}
          >
            <path
              d="M52 32 C38 25, 22 23, 10 26 L21 31 L14 35 L27 38 L22 42 L42 42 C49 41, 53 38, 52 32 Z"
              fill={wingFill}
              stroke={rimStroke}
              strokeWidth="0.7"
              opacity="0.72"
            />
          </g>
        </g>
      )}

      {/* Body + Wedge Tail + Head + Legs */}
      <g
        style={{
          transformOrigin: '90px 64px',
          transform: `translate3d(0, ${bodyBobY.toFixed(2)}px, 0)`,
        }}
      >
        {/* Wedge-shaped tail */}
        <g
          style={{
            transformOrigin: '62px 66px',
            transform: `rotate(${tailAngle.toFixed(1)}deg)`,
          }}
        >
          <path
            d="M64 64 L22 69 L15 74 L27 77 L21 82 L50 78 L66 72 Z"
            fill={bodyFill}
            stroke={rimStroke}
            strokeWidth="0.8"
          />
        </g>

        {/* Perching / Landing talons */}
        {(isPerched || isLanding) && (
          <g stroke="#1b1f2b" strokeWidth="2.2" strokeLinecap="round">
            <path d="M84 76 L80 94 L73 97 M80 94 L87 97" />
            <path d="M94 76 L93 94 L87 97 M93 94 L100 97" />
          </g>
        )}

        {/* Unified sleek torso & chest */}
        <path
          d="M59 67 C67 56, 82 51, 98 53 C109 54, 116 61, 115 68 C113 76, 100 81, 84 80 C71 79, 62 74, 59 67 Z"
          fill={bodyFill}
          stroke={rimStroke}
          strokeWidth="0.9"
        />

        {/* Head, thick neck & heavy curved raven beak */}
        <g
          style={{
            transformOrigin: '108px 57px',
            transform: `rotate(${headTurnDeg.toFixed(1)}deg)`,
          }}
        >
          <path
            d="M97 54 C103 44, 113 40, 122 41 C129 42, 133 47, 133 53 C133 59, 125 64, 114 64 C106 64, 99 60, 97 54 Z"
            fill={bodyFill}
            stroke={rimStroke}
            strokeWidth="0.9"
          />
          <path
            d="M129 44 C139 43, 149 46, 155 51 C153 53, 148 52, 144 52 C138 52, 133 53, 129 54 Z"
            fill="#0d1018"
            stroke={rimStroke}
            strokeWidth="0.8"
          />
          <path d="M129 53 L147 53 L130 57 Z" fill="#090b10" />
          {depth !== 'far' && (
            <circle cx="123" cy="48" r="1.15" fill="#c8a46b" fillOpacity="0.65" />
          )}
        </g>

        {/* Near Wing: folded cleanly on perch, swept-back curved silhouette in flight */}
        {isPerched ? (
          <g
            style={{
              transformOrigin: '96px 58px',
              transform: `rotate(${(ruffleAmount * 5).toFixed(1)}deg)`,
            }}
          >
            <path
              d="M97 58 C86 55, 67 60, 42 74 C57 77, 78 76, 97 70 C103 67, 103 61, 97 58 Z"
              fill={wingFill}
              stroke={rimStroke}
              strokeWidth="0.9"
            />
          </g>
        ) : (
          <g
            style={{
              transformOrigin: '94px 60px',
              transform: `rotate(${nearInnerRot.toFixed(1)}deg) scaleY(${nearInnerScaleY.toFixed(2)})`,
            }}
          >
            <path
              d="M95 60 C84 42, 68 28, 48 25 C54 39, 68 51, 86 62 Z"
              fill={wingFill}
              stroke={rimStroke}
              strokeWidth="0.95"
            />
            <g
              style={{
                transformOrigin: '50px 27px',
                transform: `rotate(${nearOuterRot.toFixed(1)}deg)`,
              }}
            >
              <path
                d="M52 26 C37 16, 20 12, 6 15 L18 21 L8 24 L20 28 L10 32 L26 35 L18 39 L37 40 C45 40, 50 36, 52 26 Z"
                fill={wingFill}
                stroke={rimStroke}
                strokeWidth="0.9"
              />
            </g>
          </g>
        )}
      </g>
    </svg>
  );
};

export const FeatherSprite: React.FC<{ size?: number }> = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
    <path
      d="M23 4 C16 6, 10 12, 6 22 L4 25 M7 20 C11 19, 15 16, 18 12 M9 17 C13 15, 17 12, 21 8"
      stroke="#c8a46b"
      strokeOpacity="0.85"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
    <path
      d="M23 4 C19 10, 14 16, 7 20 C8 14, 14 7, 23 4 Z"
      fill="#0d1019"
      fillOpacity="0.92"
      stroke="rgba(160, 182, 224, 0.45)"
      strokeWidth="0.8"
    />
  </svg>
);
