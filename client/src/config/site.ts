export interface SiteConfig {
  galleryName: string;
  heroEyebrow: string;
  heroTitle: string;
  heroTagline: string;
  heroBackgroundImage: string;
  accentColor: string;
  accentColorMuted: string;
  accentColorSoft: string;
  authorCredit: string;
  footerNote: string;
}

/**
 * Central site configuration.
 * Edit the hero title, tagline, background image, and accent colour here.
 */
export const SITE_CONFIG: SiteConfig = {
  galleryName: 'Nocturne & Quill',
  heroEyebrow: 'Original Verse · Nocturnal Folio',
  heroTitle: 'Where Shadows Learn to Speak',
  // Placeholder tagline — replace with your own voice anytime
  heroTagline:
    'A quiet chamber of original poems, painted in midnight indigo, silence, and the soft rustle of raven wings.',
  // Configurable hero background image (local placeholder SVG/artwork in /public/assets)
  heroBackgroundImage: '/assets/hero-nocturne.svg',
  // Muted antique gold accent
  accentColor: '#c8a46b',
  accentColorMuted: '#9e7f4e',
  accentColorSoft: 'rgba(200, 164, 107, 0.16)',
  authorCredit: 'Written & curated by Piyush',
  footerNote: 'Every verse is a framed stillness — linger before the ravens take flight.',
};
