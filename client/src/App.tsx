import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { RavenProvider } from '@/components/ravens/RavenContext';
import { RavenLayer } from '@/components/ravens/RavenLayer';

const GalleryFeedPage = lazy(() =>
  import('@/pages/GalleryFeedPage').then((m) => ({ default: m.GalleryFeedPage })),
);
const AdminPage = lazy(() =>
  import('@/pages/AdminPage').then((m) => ({ default: m.AdminPage })),
);

const RouteFallback: React.FC = () => (
  <div className="flex h-[100dvh] items-center justify-center bg-[#07070b]">
    <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#c8a46b]/30 border-t-[#c8a46b]" />
  </div>
);

const AppRoutes: React.FC = () => {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin');

  return (
    <div className="relative min-h-[100dvh] w-full bg-[#07070b] text-[#eae5dc]">
      {!isAdmin && <RavenLayer />}
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<GalleryFeedPage />} />
          <Route path="/poem/:slug" element={<GalleryFeedPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<GalleryFeedPage />} />
        </Routes>
      </Suspense>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <RavenProvider>
        <AppRoutes />
      </RavenProvider>
    </BrowserRouter>
  );
};

export default App;
