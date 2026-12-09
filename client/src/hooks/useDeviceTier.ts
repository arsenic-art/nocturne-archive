import { useEffect, useState } from 'react';

export interface DeviceTier {
  isMobile: boolean;
  isLowEnd: boolean;
}

export function useDeviceTier(): DeviceTier {
  const [tier, setTier] = useState<DeviceTier>(() => {
    if (typeof window === 'undefined') {
      return { isMobile: false, isLowEnd: false };
    }
    const isMobile = window.innerWidth < 768;
    const cores = navigator.hardwareConcurrency ?? 4;
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
    return {
      isMobile,
      isLowEnd: cores <= 4 || mem <= 2,
    };
  });

  useEffect(() => {
    const onResize = () => {
      const isMobile = window.innerWidth < 768;
      const cores = navigator.hardwareConcurrency ?? 4;
      const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
      setTier({
        isMobile,
        isLowEnd: cores <= 4 || mem <= 2,
      });
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return tier;
}
