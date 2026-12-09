import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { RavenProvider } from '@/components/ravens/RavenContext';
import { RavenLayer } from '@/components/ravens/RavenLayer';

const GalleryFeedPage = lazy(() =>
  import('@/pages/GalleryFeedPage').then((m) => ({ default: m.GalleryFeedPage })),
);

const RouteFallback: React.FC = () => (
  <div className="flex h-[100dvh] items-center justify-center bg-[#07070b]">
    <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#c8a46b]/30 border-t-[#c8a46b]" />
  </div>
);

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <RavenProvider>
        <div className="relative h-[100dvh] w-full overflow-hidden bg-[#07070b] text-[#eae5dc]">
          <RavenLayer />
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<GalleryFeedPage />} />
              <Route path="/poem/:slug" element={<GalleryFeedPage />} />
              <Route path="*" element={<GalleryFeedPage />} />
            </Routes>
          </Suspense>
        </div>
      </RavenProvider>
    </BrowserRouter>
  );
};

export default App;
