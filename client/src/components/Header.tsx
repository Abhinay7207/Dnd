import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { CalendarHeart, Menu, Moon, Sparkles, Sun, X } from 'lucide-react';
import { BuntingStrip } from './BuntingStrip';

interface HeaderProps {
  businessName: string;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/services', label: 'Services' },
  { to: '/book', label: 'Book Event' },
];

export function Header({ businessName, theme, onToggleTheme }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        backgroundColor: 'color-mix(in srgb, var(--surface) 92%, transparent)',
        backdropFilter: 'blur(10px)',
        borderBottom: '1px solid var(--border-soft)',
      }}
    >
      <div
        className="container"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          minHeight: '68px',
        }}
      >
        <Link
          to="/"
          onClick={() => setMenuOpen(false)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '10px',
            textDecoration: 'none',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--blush), var(--butter))',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px dashed var(--stitch-color)',
              color: '#5b3a34',
              flexShrink: 0,
            }}
          >
            <Sparkles size={20} />
          </span>
          <span>
            <span
              className="font-heading"
              style={{ fontSize: '1.35rem', fontWeight: 700, display: 'block', lineHeight: 1.05 }}
            >
              {businessName}
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 700 }}>
              Party &amp; Event Decor
            </span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Primary navigation" className="desktop-nav">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                style={({ isActive }) => ({
                  padding: '9px 16px',
                  borderRadius: '999px',
                  textDecoration: 'none',
                  fontFamily: 'var(--font-heading)',
                  fontWeight: 600,
                  fontSize: '0.96rem',
                  backgroundColor: isActive
                    ? 'color-mix(in srgb, var(--blush) 30%, var(--surface))'
                    : 'transparent',
                  border: isActive ? '2px dashed var(--stitch-color)' : '2px solid transparent',
                })}
              >
                {item.label}
              </NavLink>
            ))}

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light pastel mode' : 'Switch to cozy plum dark mode'}
              title={theme === 'dark' ? 'Light pastel mode' : 'Cozy plum dark mode'}
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '50%',
                border: '2px dashed var(--stitch-color)',
                background: 'var(--surface-soft)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                marginLeft: '4px',
              }}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <Link to="/book" className="btn btn-glow btn-sm" style={{ marginLeft: '4px' }}>
              <CalendarHeart size={16} />
              Book Now
            </Link>
          </div>
        </nav>

        {/* Mobile Controls */}
        <div className="mobile-controls" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light pastel mode' : 'Switch to cozy plum dark mode'}
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '50%',
              border: '2px dashed var(--stitch-color)',
              background: 'var(--surface-soft)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '14px',
              border: '2px dashed var(--stitch-color)',
              background: 'var(--surface-soft)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          aria-label="Mobile navigation"
          style={{
            padding: '12px 18px 18px',
            borderTop: '1px dashed var(--stitch-color)',
            background: 'var(--surface)',
          }}
        >
          <div style={{ display: 'grid', gap: '8px' }}>
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMenuOpen(false)}
                style={({ isActive }) => ({
                  padding: '12px 16px',
                  borderRadius: '16px',
                  textDecoration: 'none',
                  fontFamily: 'var(--font-heading)',
                  fontWeight: 600,
                  backgroundColor: isActive
                    ? 'color-mix(in srgb, var(--blush) 28%, var(--surface))'
                    : 'var(--surface-soft)',
                  border: '1.5px dashed var(--stitch-color)',
                })}
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>
      )}

      <BuntingStrip />

      <style>{`
        .desktop-nav { display: none; }
        .mobile-controls { display: flex; }
        @media (min-width: 768px) {
          .desktop-nav { display: block; }
          .mobile-controls { display: none !important; }
        }
      `}</style>
    </header>
  );
}
