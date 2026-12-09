import React, { useState } from 'react';

interface ImageWithSkeletonProps {
  src: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  loading?: 'lazy' | 'eager';
}

export const ImageWithSkeleton: React.FC<ImageWithSkeletonProps> = ({
  src,
  alt,
  className = '',
  style,
  loading = 'lazy',
}) => {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0c0f18]">
      {!loaded && (
        <div
          aria-hidden="true"
          className="animate-skeleton-shimmer absolute inset-0 bg-gradient-to-r from-[#0e111b] via-[#1a2033] to-[#0e111b] bg-[length:200%_100%]"
        />
      )}
      <img
        src={src}
        alt={alt}
        loading={loading}
        onLoad={() => setLoaded(true)}
        className={`${className} transition-opacity duration-300 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
        style={style}
      />
    </div>
  );
};
