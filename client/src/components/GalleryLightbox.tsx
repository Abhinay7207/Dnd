import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarHeart, ChevronLeft, ChevronRight, MapPin, Palette, X } from 'lucide-react';
import type { GalleryItem } from '../types';

interface GalleryLightboxProps {
  items: GalleryItem[];
  activeIndex: number | null;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}

export function GalleryLightbox({
  items,
  activeIndex,
  onClose,
  onNavigate,
}: GalleryLightboxProps) {
  const isOpen = activeIndex !== null && items[activeIndex] !== undefined;
  const item = isOpen ? items[activeIndex] : null;
  const [photoIdx, setPhotoIdx] = useState(0);

  useEffect(() => {
    setPhotoIdx(0);
  }, [activeIndex, item?.id]);

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onNavigate((activeIndex! + 1) % items.length);
      if (e.key === 'ArrowLeft') onNavigate((activeIndex! - 1 + items.length) % items.length);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, activeIndex, items.length, onClose, onNavigate]);

  if (!isOpen || !item || activeIndex === null) return null;

  const photos = item.images && item.images.length > 0 ? item.images : [item.imageUrl];
  const currentPhoto = photos[Math.min(photoIdx, photos.length - 1)] || item.imageUrl;
  const bookUrl = `/book?eventType=${encodeURIComponent(item.category)}&inspiration=${encodeURIComponent(item.title)}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        backgroundColor: 'rgba(35, 20, 40, 0.78)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#ffffff',
          color: '#5b3a34',
          borderRadius: '26px',
          maxWidth: '760px',
          width: '100%',
          maxHeight: '90vh',
          overflow: 'auto',
          padding: '16px 16px 22px',
          boxShadow: '0 24px 60px rgba(0,0,0,0.35)',
          position: 'relative',
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close photo preview"
          style={{
            position: 'absolute',
            top: '14px',
            right: '14px',
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            border: '2px dashed rgba(91, 58, 52, 0.25)',
            background: '#fff4ef',
            color: '#5b3a34',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            zIndex: 2,
          }}
        >
          <X size={20} />
        </button>

        <div
          style={{
            borderRadius: '18px',
            overflow: 'hidden',
            background: '#fff4ef',
            maxHeight: '54vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <img
            src={currentPhoto}
            alt={item.altText || item.title}
            style={{ width: '100%', maxHeight: '54vh', objectFit: 'contain' }}
          />
        </div>

        {/* Multi-photo switcher for this event */}
        {photos.length > 1 && (
          <div
            style={{
              display: 'flex',
              gap: '8px',
              overflowX: 'auto',
              padding: '10px 4px 2px',
            }}
          >
            {photos.map((url, idx) => (
              <button
                key={url + idx}
                type="button"
                onClick={() => setPhotoIdx(idx)}
                aria-label={`View photo ${idx + 1} of ${photos.length}`}
                style={{
                  width: '62px',
                  height: '62px',
                  padding: 0,
                  borderRadius: '12px',
                  overflow: 'hidden',
                  flexShrink: 0,
                  cursor: 'pointer',
                  border: idx === photoIdx ? '3px solid #f6a6b8' : '2px solid rgba(91,58,52,0.15)',
                  background: '#fff4ef',
                }}
              >
                <img
                  src={url}
                  alt={`${item.title} view ${idx + 1}`}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </button>
            ))}
          </div>
        )}

        <div style={{ padding: '14px 6px 4px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
            <span
              style={{
                display: 'inline-block',
                fontSize: '0.8rem',
                fontWeight: 800,
                padding: '4px 12px',
                borderRadius: '999px',
                background: '#fff4ef',
                color: '#8c6b63',
                border: '1px dashed rgba(140,107,99,0.4)',
              }}
            >
              {item.category}
            </span>
            {item.themeColors && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  padding: '4px 12px',
                  borderRadius: '999px',
                  background: '#fff9f6',
                  color: '#5b3a34',
                  border: '1px solid rgba(91,58,52,0.12)',
                }}
              >
                <Palette size={13} />
                {item.themeColors}
              </span>
            )}
            {item.eventLocation && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  padding: '4px 12px',
                  borderRadius: '999px',
                  background: '#fff9f6',
                  color: '#5b3a34',
                  border: '1px solid rgba(91,58,52,0.12)',
                }}
              >
                <MapPin size={13} />
                {item.eventLocation}
              </span>
            )}
          </div>

          <h3 className="font-heading" style={{ fontSize: '1.45rem', color: '#5b3a34', marginBottom: '6px' }}>
            {item.title}
          </h3>
          {(item.details || item.caption) && (
            <p style={{ color: '#6f5049', margin: '0 0 16px', lineHeight: 1.55 }}>
              {item.details || item.caption}
            </p>
          )}

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ color: '#5b3a34' }}
                onClick={() => onNavigate((activeIndex - 1 + items.length) % items.length)}
                aria-label="Previous event"
              >
                <ChevronLeft size={16} />
                Prev Event
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ color: '#5b3a34' }}
                onClick={() => onNavigate((activeIndex + 1) % items.length)}
                aria-label="Next event"
              >
                Next Event
                <ChevronRight size={16} />
              </button>
            </div>

            <Link to={bookUrl} className="btn btn-glow btn-sm" onClick={onClose}>
              <CalendarHeart size={16} />
              Book a similar look
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
