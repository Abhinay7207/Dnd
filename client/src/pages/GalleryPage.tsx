import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarHeart, Images } from 'lucide-react';
import type { GalleryItem } from '../types';
import { PolaroidCard } from '../components/PolaroidCard';
import { GalleryLightbox } from '../components/GalleryLightbox';

interface GalleryPageProps {
  gallery: GalleryItem[];
}

const CATEGORIES = [
  'All',
  'Birthdays',
  'Weddings & Engagements',
  'Christenings',
  "Kids' Parties",
  'Christmas & Special Events',
] as const;

export function GalleryPage({ gallery }: GalleryPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'All') return gallery;
    return gallery.filter((item) => item.category === selectedCategory);
  }, [gallery, selectedCategory]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { All: gallery.length };
    for (const cat of CATEGORIES) {
      if (cat !== 'All') {
        map[cat] = gallery.filter((g) => g.category === cat).length;
      }
    }
    return map;
  }, [gallery]);

  return (
    <div className="section-band" style={{ paddingTop: '36px' }}>
      <div className="container">
        <div className="section-header">
          <span className="pill-badge" style={{ marginBottom: '10px' }}>
            <Images size={15} />
            Our Portfolio
          </span>
          <h1 style={{ fontSize: 'clamp(2rem, 4.4vw, 2.9rem)', marginBottom: '10px' }}>
            Sweet setups &amp; glowing backdrops
          </h1>
          <p>
            Browse our recent birthdays, weddings &amp; engagements, christenings, and kids&apos;
            parties. Tap any polaroid to zoom in or request a similar look.
          </p>
        </div>

        {/* Category Filters */}
        <div
          role="group"
          aria-label="Filter gallery by celebration type"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '10px',
            marginBottom: '34px',
          }}
        >
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                className={`choice-chip ${active ? 'choice-chip--active' : ''}`}
                aria-pressed={active}
                onClick={() => {
                  setSelectedCategory(category);
                  setLightboxIndex(null);
                }}
              >
                <span>{category}</span>
                <span
                  style={{
                    fontSize: '0.78rem',
                    padding: '1px 8px',
                    borderRadius: '999px',
                    background: active ? 'rgba(255,255,255,0.55)' : 'var(--bg)',
                  }}
                >
                  {counts[category] || 0}
                </span>
              </button>
            );
          })}
        </div>

        {filteredItems.length === 0 ? (
          <div className="stitched-card" style={{ textAlign: 'center', padding: '42px 24px' }}>
            <p style={{ color: 'var(--muted)', marginBottom: '16px' }}>
              No photos in this category yet — check back soon or send us your dream theme!
            </p>
            <Link to="/book" className="btn btn-glow btn-sm">
              <CalendarHeart size={16} />
              Tell us your idea
            </Link>
          </div>
        ) : (
          <div className="masonry-grid">
            {filteredItems.map((item, idx) => (
              <div key={item.id} className="masonry-item">
                <PolaroidCard
                  item={item}
                  index={idx}
                  onSelect={() => setLightboxIndex(idx)}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      <GalleryLightbox
        items={filteredItems}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={(next) => setLightboxIndex(next)}
      />
    </div>
  );
}
