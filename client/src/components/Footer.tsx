import { Link } from 'react-router-dom';
import { Heart, Mail, MessageCircle, Phone } from 'lucide-react';
import type { SiteSettings } from '../types';

interface FooterProps {
  settings: SiteSettings;
}

export function Footer({ settings }: FooterProps) {
  return (
    <footer
      style={{
        background: 'var(--bg-alt)',
        borderTop: '2px dashed var(--stitch-color)',
        padding: '44px 0 36px',
        marginTop: '48px',
      }}
    >
      <div className="container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '28px',
            marginBottom: '28px',
          }}
        >
          <div>
            <h3 className="font-heading" style={{ fontSize: '1.35rem', marginBottom: '8px' }}>
              {settings.businessName}
            </h3>
            <p style={{ color: 'var(--muted)', margin: '0 0 12px', fontSize: '0.96rem' }}>
              Soft, cozy pastel event decor — balloon garlands, glowing backdrops, neon signs,
              and teddy bear props styled with love.
            </p>
            <p style={{ color: 'var(--muted)', margin: 0, fontSize: '0.88rem' }}>
              {settings.serviceArea}
            </p>
          </div>

          <div>
            <h4 className="font-heading" style={{ fontSize: '1.08rem', marginBottom: '10px' }}>
              Explore
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '8px' }}>
              <li>
                <Link to="/gallery" style={{ textDecoration: 'none', fontWeight: 700 }}>
                  Party Gallery
                </Link>
              </li>
              <li>
                <Link to="/services" style={{ textDecoration: 'none', fontWeight: 700 }}>
                  Services &amp; Packages
                </Link>
              </li>
              <li>
                <Link to="/book" style={{ textDecoration: 'none', fontWeight: 700 }}>
                  Quick 2-Min Booking
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading" style={{ fontSize: '1.08rem', marginBottom: '10px' }}>
              Chat with Us
            </h4>
            <div style={{ display: 'grid', gap: '8px', fontSize: '0.94rem' }}>
              {settings.phone && (
                <a
                  href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', textDecoration: 'none' }}
                >
                  <Phone size={16} />
                  <span>{settings.phone}</span>
                </a>
              )}
              {settings.email && (
                <a
                  href={`mailto:${settings.email}`}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', textDecoration: 'none' }}
                >
                  <Mail size={16} />
                  <span>{settings.email}</span>
                </a>
              )}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
                {settings.messengerUrl && (
                  <a
                    href={settings.messengerUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-soft btn-sm"
                  >
                    <MessageCircle size={15} />
                    Messenger
                  </a>
                )}
                {settings.facebookUrl && (
                  <a
                    href={settings.facebookUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-ghost btn-sm"
                  >
                    Facebook
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            borderTop: '1.5px dashed var(--stitch-color)',
            paddingTop: '18px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            fontSize: '0.88rem',
            color: 'var(--muted)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            Made with <Heart size={14} fill="var(--blush)" color="var(--blush)" /> for sweet celebrations
          </span>
          <span>&copy; {new Date().getFullYear()} {settings.businessName}</span>
        </div>
      </div>
    </footer>
  );
}
