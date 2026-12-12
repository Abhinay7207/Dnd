import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { api } from './api';
import type { PublicSiteData } from './types';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { MobileQuickBar } from './components/MobileQuickBar';
import { HomePage } from './pages/HomePage';
import { GalleryPage } from './pages/GalleryPage';
import { ServicesPage } from './pages/ServicesPage';
import { BookPage } from './pages/BookPage';
import { OwnerPage } from './pages/OwnerPage';

const FALLBACK_SITE: PublicSiteData = {
  settings: {
    businessName: "Carl's D&D",
    heroHeadline: 'Sweet, cozy parties for your little ones.',
    heroSubheadline:
      'Handcrafted pastel balloon garlands, warm glowing backdrops, neon signs, and cuddly teddy bear cutouts styled with love for birthdays, weddings, christenings & kids’ parties.',
    heroBadge: 'Bespoke Pastel Event Styling',
    heroImageUrl: '/images/real-birthday-arch.jpg',
    heroImageAlt: 'Glowing pink and gold draped birthday arch with Happy Birthday neon sign and rose florals',
    phone: '',
    email: '',
    facebookUrl: 'https://www.facebook.com/',
    messengerUrl: 'https://m.me/',
    serviceArea: 'Full delivery, setup & pack-down included',
    bookingTurnaround: 'Thank you! We will review your date and message you back soon.',
    ctaHeadline: 'Ready to make your celebration glow?',
    ctaSubheadline: 'Reserve your date in under 2 minutes — no payment needed upfront.',
  },
  gallery: [],
  services: [],
  testimonials: [],
};

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function AppShell({
  siteData,
  theme,
  onToggleTheme,
  loadSite,
}: {
  siteData: PublicSiteData;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  loadSite: () => Promise<void>;
}) {
  const { pathname } = useLocation();
  const isOwnerRoute = pathname.startsWith('/owner');

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {!isOwnerRoute && (
        <Header
          businessName={siteData.settings.businessName}
          theme={theme}
          onToggleTheme={onToggleTheme}
        />
      )}

      <main id="main-content" style={{ flex: 1 }}>
        <Routes>
          <Route
            path="/"
            element={
              <HomePage
                settings={siteData.settings}
                gallery={siteData.gallery}
                services={siteData.services}
                testimonials={siteData.testimonials}
              />
            }
          />
          <Route path="/gallery" element={<GalleryPage gallery={siteData.gallery} />} />
          <Route path="/services" element={<ServicesPage services={siteData.services} />} />
          <Route
            path="/book"
            element={<BookPage settings={siteData.settings} services={siteData.services} />}
          />
          <Route
            path="/owner"
            element={
              <OwnerPage
                settings={siteData.settings}
                gallery={siteData.gallery}
                services={siteData.services}
                testimonials={siteData.testimonials}
                onRefreshPublicData={loadSite}
                theme={theme}
                onToggleTheme={onToggleTheme}
              />
            }
          />
        </Routes>
      </main>

      {!isOwnerRoute && <Footer settings={siteData.settings} />}
      {!isOwnerRoute && <MobileQuickBar />}
    </div>
  );
}

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('carls_dnd_theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  const [siteData, setSiteData] = useState<PublicSiteData>(FALLBACK_SITE);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('carls_dnd_theme', theme);
  }, [theme]);

  const loadSite = useCallback(async () => {
    try {
      const data = await api.getPublicSite();
      setSiteData(data);
    } catch {
      // Keep fallback data if offline during initial load
    }
  }, []);

  useEffect(() => {
    loadSite();

    const source = new EventSource('/api/public/stream');
    source.addEventListener('site_updated', () => {
      loadSite();
    });
    source.onerror = () => {
      // Serverless hosts (e.g. Vercel) return 204 for SSE; fall back cleanly to interval + focus sync
      source.close();
    };

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadSite();
      }
    }, 15000);

    const onFocus = () => loadSite();
    window.addEventListener('focus', onFocus);

    return () => {
      source.close();
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [loadSite]);

  return (
    <BrowserRouter>
      <ScrollToTop />
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <AppShell
        siteData={siteData}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
        loadSite={loadSite}
      />
    </BrowserRouter>
  );
}

export default App;
