import React from 'react';

interface CyberHudFrameProps {
  children: React.ReactNode;
  active?: boolean;
  shape?: 'pill' | 'oct' | 'panel';
  className?: string;
}

/**
 * Cyberpunk-Gothic HUD frame around buttons, icons, and cards:
 * chamfered corners / angled SVG brackets with antique-gold and ice-cyan accents.
 */
export const CyberHudFrame: React.FC<CyberHudFrameProps> = ({
  children,
  active = false,
  shape = 'pill',
  className = '',
}) => {
  if (shape === 'oct') {
    return (
      <div className={`relative inline-flex items-center justify-center ${className}`}>
        {/* Octagonal cyberpunk bezel */}
        <svg
          aria-hidden="true"
          viewBox="0 0 56 56"
          className="pointer-events-none absolute -inset-1 h-[calc(100%+8px)] w-[calc(100%+8px)]"
        >
          <polygon
            points="14,2 42,2 54,14 54,42 42,54 14,54 2,42 2,14"
            fill="none"
            stroke={active ? '#c8a46b' : 'rgba(200, 164, 107, 0.42)'}
            strokeWidth={active ? '1.6' : '1.1'}
          />
          {/* Top-left & bottom-right cyan cyberpunk telemetry ticks */}
          <polyline
            points="2,18 2,14 14,2 18,2"
            fill="none"
            stroke={active ? '#7fd4eb' : 'rgba(127, 212, 235, 0.5)'}
            strokeWidth="1.5"
          />
          <polyline
            points="38,54 42,54 54,42 54,38"
            fill="none"
            stroke={active ? '#7fd4eb' : 'rgba(127, 212, 235, 0.5)'}
            strokeWidth="1.5"
          />
        </svg>
        {children}
      </div>
    );
  }

  return (
    <div className={`relative inline-flex ${className}`}>
      {/* Corner reticle brackets */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -top-[2px] -left-[2px] h-2 w-2 border-t border-l transition-colors ${
          active ? 'border-cyan-300' : 'border-[#c8a46b]/70'
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -top-[2px] -right-[2px] h-2 w-2 border-t border-r transition-colors ${
          active ? 'border-[#c8a46b]' : 'border-cyan-300/55'
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-[2px] -left-[2px] h-2 w-2 border-b border-l transition-colors ${
          active ? 'border-[#c8a46b]' : 'border-cyan-300/55'
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -right-[2px] -bottom-[2px] h-2 w-2 border-r border-b transition-colors ${
          active ? 'border-cyan-300' : 'border-[#c8a46b]/70'
        }`}
      />
      {children}
    </div>
  );
};
