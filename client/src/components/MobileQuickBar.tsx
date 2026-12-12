import { NavLink } from 'react-router-dom';
import { CalendarHeart, Home, Images, Sparkles } from 'lucide-react';

export function MobileQuickBar() {
  return (
    <nav
      aria-label="Quick mobile bar"
      className="mobile-quick-bar"
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 45,
        background: 'color-mix(in srgb, var(--surface) 96%, transparent)',
        backdropFilter: 'blur(10px)',
        borderTop: '2px dashed var(--stitch-color)',
        padding: '8px 10px',
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: '6px',
      }}
    >
      <NavLink to="/" end className={({ isActive }) => `mqb-item ${isActive ? 'mqb-active' : ''}`}>
        <Home size={18} />
        <span>Home</span>
      </NavLink>
      <NavLink to="/gallery" className={({ isActive }) => `mqb-item ${isActive ? 'mqb-active' : ''}`}>
        <Images size={18} />
        <span>Gallery</span>
      </NavLink>
      <NavLink to="/services" className={({ isActive }) => `mqb-item ${isActive ? 'mqb-active' : ''}`}>
        <Sparkles size={18} />
        <span>Services</span>
      </NavLink>
      <NavLink to="/book" className="mqb-item mqb-cta">
        <CalendarHeart size={18} />
        <span>Book</span>
      </NavLink>

      <style>{`
        .mobile-quick-bar {
          display: grid;
        }
        @media (min-width: 768px) {
          .mobile-quick-bar {
            display: none !important;
          }
        }
        .mqb-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 2px;
          padding: 6px 4px;
          border-radius: 14px;
          text-decoration: none;
          font-size: 0.74rem;
          font-weight: 800;
          color: var(--text);
        }
        .mqb-active {
          background: color-mix(in srgb, var(--blush) 26%, var(--surface));
        }
        .mqb-cta {
          background: linear-gradient(135deg, var(--blush), var(--glow-pink));
          color: #46232a;
        }
      `}</style>
    </nav>
  );
}
