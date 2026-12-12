import { Images } from 'lucide-react';
import type { GalleryItem } from '../types';

interface PolaroidCardProps {
  item: GalleryItem;
  index: number;
  onSelect: (item: GalleryItem) => void;
}

export function PolaroidCard({ item, index, onSelect }: PolaroidCardProps) {
  const tiltClass = `polaroid-tilt-${index % 4}`;
  const photoCount = item.images?.length || 1;

  return (
    <button
      type="button"
      className={`polaroid ${tiltClass}`}
      onClick={() => onSelect(item)}
      aria-label={`View ${item.title} (${item.category})`}
    >
      <div className="polaroid-photo" style={{ position: 'relative' }}>
        <img src={item.imageUrl} alt={item.altText || item.title} loading="lazy" />
        {photoCount > 1 && (
          <span
            style={{
              position: 'absolute',
              top: '10px',
              right: '10px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '4px 10px',
              borderRadius: '999px',
              background: 'rgba(255, 249, 246, 0.94)',
              color: '#5b3a34',
              fontSize: '0.75rem',
              fontWeight: 800,
              boxShadow: '0 4px 12px rgba(91,58,52,0.16)',
            }}
          >
            <Images size={13} />
            {photoCount} photos
          </span>
        )}
      </div>
      <div className="polaroid-caption">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            marginBottom: '4px',
          }}
        >
          <h3 className="polaroid-title">{item.title}</h3>
          <span
            style={{
              fontSize: '0.72rem',
              fontWeight: 800,
              padding: '2px 9px',
              borderRadius: '999px',
              background: '#fff4ef',
              color: '#8c6b63',
              border: '1px dashed rgba(140, 107, 99, 0.35)',
              whiteSpace: 'nowrap',
            }}
          >
            {item.category}
          </span>
        </div>
        {item.caption && <p className="polaroid-sub">{item.caption}</p>}
      </div>
    </button>
  );
}
