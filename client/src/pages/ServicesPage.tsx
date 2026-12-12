import { Link } from 'react-router-dom';
import { CalendarHeart, Check, Sparkles } from 'lucide-react';
import type { ServiceItem } from '../types';
import { ServiceIcon } from '../components/ServiceIcon';

interface ServicesPageProps {
  services: ServiceItem[];
}

export function ServicesPage({ services }: ServicesPageProps) {
  const packages = services.filter((s) => s.isPackage);
  const individual = services.filter((s) => !s.isPackage);

  function renderServiceCard(svc: ServiceItem, isPkg: boolean) {
    return (
      <article
        key={svc.id}
        className={`stitched-card tint-${svc.accentColor || 'blush'}`}
        style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
      >
        <div>
          {svc.imageUrl && (
            <div
              style={{
                borderRadius: '18px',
                overflow: 'hidden',
                aspectRatio: '16 / 10',
                marginBottom: '14px',
                background: 'var(--surface)',
                border: '2px solid rgba(255,255,255,0.7)',
              }}
            >
              <img
                src={svc.imageUrl}
                alt={svc.name}
                loading="lazy"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>
          )}

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              marginBottom: '12px',
            }}
          >
            <span
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '14px',
                background: 'var(--surface)',
                border: '2px dashed var(--stitch-color)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ServiceIcon name={svc.iconName} />
            </span>
            <span
              className="font-heading"
              style={{
                fontWeight: 700,
                fontSize: isPkg ? '1rem' : '0.9rem',
                padding: '5px 14px',
                borderRadius: '999px',
                background: 'var(--surface)',
                border: '1.5px dashed var(--stitch-color)',
              }}
            >
              {svc.priceLabel}
            </span>
          </div>

          <h3
            className="font-heading"
            style={{ fontSize: isPkg ? '1.38rem' : '1.24rem', marginBottom: '8px' }}
          >
            {svc.name}
          </h3>
          <p style={{ color: 'var(--muted)', margin: '0 0 14px', fontSize: '0.95rem' }}>
            {svc.shortDesc}
          </p>

          {svc.inclusions.length > 0 && (
            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                margin: '0 0 18px',
                display: 'grid',
                gap: '6px',
              }}
            >
              {svc.inclusions.map((inc, idx) => (
                <li
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '8px',
                    fontSize: '0.92rem',
                  }}
                >
                  <Check size={16} color="var(--blush)" style={{ marginTop: '3px', flexShrink: 0 }} />
                  <span>{inc}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <Link
          to={`/book?service=${encodeURIComponent(svc.name)}`}
          className={isPkg ? 'btn btn-glow' : 'btn btn-soft btn-sm'}
          style={{ width: '100%' }}
        >
          {isPkg && <CalendarHeart size={17} />}
          {isPkg ? 'Choose this package' : 'Add to my booking'}
        </Link>
      </article>
    );
  }

  return (
    <div className="section-band" style={{ paddingTop: '36px' }}>
      <div className="container">
        <div className="section-header">
          <span className="pill-badge" style={{ marginBottom: '10px' }}>
            <Sparkles size={15} />
            Services &amp; Packages
          </span>
          <h1 style={{ fontSize: 'clamp(2rem, 4.4vw, 2.9rem)', marginBottom: '10px' }}>
            Cozy styling tailored to your party
          </h1>
          <p>
            Every booking includes color matching, delivery, gentle setup, and effortless pack-down.
            Pick a ready-to-go package or mix individual pieces.
          </p>
        </div>

        {packages.length > 0 && (
          <div style={{ marginBottom: '48px' }}>
            <h2
              className="font-heading"
              style={{ fontSize: '1.65rem', marginBottom: '18px', textAlign: 'center' }}
            >
              Curated Party Packages
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '22px',
              }}
            >
              {packages.map((pkg) => renderServiceCard(pkg, true))}
            </div>
          </div>
        )}

        <div>
          <h2
            className="font-heading"
            style={{ fontSize: '1.65rem', marginBottom: '18px', textAlign: 'center' }}
          >
            Individual Decor &amp; Add-Ons
          </h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
              gap: '20px',
            }}
          >
            {individual.map((svc) => renderServiceCard(svc, false))}
          </div>
        </div>
      </div>
    </div>
  );
}
