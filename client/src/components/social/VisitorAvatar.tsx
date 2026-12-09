import React from 'react';

interface AvatarProps {
  avatarId: number;
  size?: number;
  className?: string;
}

export const AVATAR_LABELS: Record<number, string> = {
  0: 'Anonymous Shadow',
  1: 'Raven Crest',
  2: 'Crescent Sigil',
  3: 'Velvet Moth',
  4: 'Eclipse Eye',
  5: 'Broken Crown',
  6: 'Gilded Quill',
  7: 'Thorny Rose',
  8: 'Nocturnal Key',
  9: 'Lantern Flame',
  10: 'Obsidian Star',
};

/**
 * 10 custom gothic/abstract SVG avatars + avatarId 0 (default Anonymous silhouette).
 */
export const VisitorAvatar: React.FC<AvatarProps> = ({
  avatarId,
  size = 36,
  className = '',
}) => {
  const id = avatarId >= 1 && avatarId <= 10 ? avatarId : 0;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-label={AVATAR_LABELS[id]}
      className={`shrink-0 rounded-full border border-[#c8a46b]/30 bg-[#0d1019] ${className}`}
    >
      <circle cx="24" cy="24" r="22" fill="#0d101a" />
      <circle
        cx="24"
        cy="24"
        r="20.5"
        stroke="#c8a46b"
        strokeOpacity="0.22"
        strokeWidth="1"
      />
      {id === 0 && (
        <g stroke="#8e8a82" strokeWidth="1.5" strokeLinecap="round">
          <circle cx="24" cy="19" r="5.5" />
          <path d="M13.5 36.5c2-5.2 6-7.5 10.5-7.5s8.5 2.3 10.5 7.5" />
        </g>
      )}
      {id === 1 && (
        <path
          d="M12 31c5-9 10-14 14-14 2.5 0 4.5 1.5 5 3.5l5 1.5-4.5 2.5c-.5 5-5.5 9.5-12.5 10.5L15 38l1.5-4.5-4.5-2.5z"
          fill="#c8a46b"
          fillOpacity="0.85"
        />
      )}
      {id === 2 && (
        <g>
          <path
            d="M27.5 13.5a11 11 0 1 0 0 21 8.8 8.8 0 1 1 0-21z"
            fill="#c8a46b"
          />
          <circle cx="30" cy="21" r="1.6" fill="#e8dfc8" />
        </g>
      )}
      {id === 3 && (
        <g stroke="#c8a46b" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M24 14v20" />
          <path
            d="M24 19c-6-6-12-3-11 4 1 5 6 7 11 4 5 3 10 1 11-4 1-7-5-10-11-4z"
            fill="#c8a46b"
            fillOpacity="0.2"
          />
          <path d="M24 14l-3-3M24 14l3-3" />
        </g>
      )}
      {id === 4 && (
        <g>
          <path
            d="M10 24c4-6 9-9 14-9s10 3 14 9c-4 6-9 9-14 9s-10-3-14-9z"
            stroke="#c8a46b"
            strokeWidth="1.5"
          />
          <circle cx="24" cy="24" r="5" fill="#c8a46b" fillOpacity="0.8" />
          <circle cx="24" cy="24" r="2.2" fill="#090b12" />
        </g>
      )}
      {id === 5 && (
        <path
          d="M12 31l3-13 6 6 3-9 3 9 6-6 3 13H12z"
          stroke="#c8a46b"
          strokeWidth="1.6"
          fill="#c8a46b"
          fillOpacity="0.22"
          strokeLinejoin="round"
        />
      )}
      {id === 6 && (
        <g stroke="#c8a46b" strokeWidth="1.6" strokeLinecap="round">
          <path
            d="M33 13c-8 2-14 9-16 19l-3 3 3-3c7-2 13-8 16-19z"
            fill="#c8a46b"
            fillOpacity="0.22"
          />
          <path d="M17 32l8-8" />
        </g>
      )}
      {id === 7 && (
        <g stroke="#c8a46b" strokeWidth="1.5" strokeLinecap="round">
          <circle cx="24" cy="20" r="6" fill="#c8a46b" fillOpacity="0.2" />
          <path d="M24 26v11M24 31l-4-2.5M24 34l4-2.5" />
        </g>
      )}
      {id === 8 && (
        <g stroke="#c8a46b" strokeWidth="1.6" strokeLinecap="round">
          <circle cx="24" cy="17" r="5" />
          <path d="M24 22v14M24 31h5M24 35h3.5" />
        </g>
      )}
      {id === 9 && (
        <g>
          <path
            d="M24 12c4 6 7 9.5 7 14a7 7 0 1 1-14 0c0-4.5 3-8 7-14z"
            fill="#c8a46b"
            fillOpacity="0.3"
            stroke="#c8a46b"
            strokeWidth="1.5"
          />
          <path d="M24 20c2 3 3 5 3 7a3 3 0 1 1-6 0c0-2 1-4 3-7z" fill="#e5c890" />
        </g>
      )}
      {id === 10 && (
        <path
          d="M24 11l3 9.5L37 24l-10 3.5L24 37l-3-9.5L11 24l10-3.5L24 11z"
          fill="#c8a46b"
          fillOpacity="0.3"
          stroke="#c8a46b"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
};
