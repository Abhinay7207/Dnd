import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarHeart,
  CheckCircle2,
  Images,
  MessageCircle,
  Sparkles,
  Star,
} from 'lucide-react';
import type { GalleryItem, ServiceItem, SiteSettings, Testimonial } from '../types';
import { TeddyMascot } from '../components/TeddyMascot';
import { ScallopedDivider } from '../components/ScallopedDivider';
import { PolaroidCard } from '../components/PolaroidCard';
import { GalleryLightbox } from '../components/GalleryLightbox';
import { ServiceIcon } from '../components/ServiceIcon';

interface HomePageProps {
  settings: SiteSettings;
  gallery: GalleryItem[];
  services: ServiceItem[];
  testimonials: Testimonial[];
}

export function HomePage({ settings, gallery, services, testimonials }: HomePageProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const featuredGallery = gallery.filter((g) => g.featured).slice(0, 4);
  const displayGallery = featuredGallery.length > 0 ? featuredGallery : gallery.slice(0, 4);
  const whatWeDo = services.filter((s) => !s.isPackage).slice(0, 4);
  const visibleTestimonials = testimonials.filter((t) => t.featured).slice(0, 3);

  return (
    <div>
      {/* HERO */}
      <section
        style={{
          position: 'relative',
          padding: '36px 0 56px',
          overflow: 'hidden',
        }}
      >
        {/* Floating balloon dots */}
        <span
          aria-hidden="true"
          className="balloon-dot"
          style={{
            width: '44px',
            height: '44px',
            background: 'var(--blush)',
            top: '28px',
            left: '6%',
          }}
        />
        <span
          aria-hidden="true"
          className="balloon-dot balloon-dot--2"
          style={{
            width: '32px',
            height: '32px',
            background: 'var(--butter)',
            top: '90px',
            right: '8%',
          }}
        />
        <span
          aria-hidden="true"
          className="balloon-dot balloon-dot--3"
          style={{
            width: '26px',
            height: '26px',
            background: 'var(--lavender)',
            bottom: '48px',
            left: '12%',
          }}
        />
        <span
          aria-hidden="true"
          className="balloon-dot balloon-dot--4"
          style={{
            width: '38px',
            height: '38px',
            background: 'var(--peach)',
            bottom: '28px',
            right: '14%',
          }}
        />

        <div className="container">
          <div className="hero-grid">
            <div style={{ position: 'relative', zIndex: 2 }}>
              <span className="pill-badge" style={{ marginBottom: '16px' }}>
                <Sparkles size={15} />
                {settings.heroBadge || 'Bespoke Pastel Event Styling'}
              </span>

              <h1
                style={{
                  fontSize: 'clamp(2.2rem, 5.2vw, 3.55rem)',
                  marginBottom: '16px',
                  letterSpacing: '-0.01em',
                }}
              >
                {settings.heroHeadline}
              </h1>

              <p
                style={{
                  fontSize: 'clamp(1.04rem, 2vw, 1.18rem)',
                  color: 'var(--muted)',
                  maxWidth: '520px',
                  margin: '0 0 26px',
                }}
              >
                {settings.heroSubheadline}
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginBottom: '22px' }}>
                <Link to="/book" className="btn btn-glow">
                  <CalendarHeart size={19} />
                  Book your event
                </Link>
                <Link to="/gallery" className="btn btn-soft">
                  <Images size={19} />
                  See our work
                </Link>
              </div>

              <p
                style={{
                  fontSize: '0.9rem',
                  color: 'var(--muted)',
                  margin: 0,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <CheckCircle2 size={16} color="var(--blush)" />
                <span>Takes under 2 minutes on your phone &bull; No upfront payment</span>
              </p>
            </div>

            {/* Glowing Arch Frame + Friendly Teddy Mascot */}
            <div className="arch-frame-wrap">
              <div className="arch-frame">
                <div className="arch-frame-inner">
                  <img
                    src={settings.heroImageUrl || '/images/hero-arch.svg'}
                    alt={settings.heroImageAlt || 'Pastel glowing party arch with teddy bear prop'}
                  />
                </div>
              </div>
              <div className="hero-mascot">
                <TeddyMascot size={132} />
              </div>
            </div>
          </div>
        </div>
      </section>

      <ScallopedDivider fill="var(--bg-alt)" />

      {/* FEATURED GALLERY STRIP */}
      <section className="section-band section-band--alt">
        <div className="container">
          <div className="section-header">
            <span className="pill-badge" style={{ marginBottom: '10px' }}>
              Fresh From Our Recent Parties
            </span>
            <h2>Little moments, styled with love</h2>
            <p>
              Tap any polaroid to peek closer at our glowing arches, balloon garlands, and teddy props.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '22px',
              marginBottom: '30px',
            }}
          >
            {displayGallery.map((item, idx) => (
              <PolaroidCard
                key={item.id}
                item={item}
                index={idx}
                onSelect={() => setLightboxIndex(idx)}
              />
            ))}
          </div>

          <div style={{ textAlign: 'center' }}>
            <Link to="/gallery" className="btn btn-primary">
              Explore full gallery
              <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      <ScallopedDivider fill="var(--bg)" />

      {/* WHAT WE DO */}
      <section className="section-band">
        <div className="container">
          <div className="section-header">
            <span className="pill-badge" style={{ marginBottom: '10px' }}>
              What We Do
            </span>
            <h2>Everything for a cozy, picture-perfect setup</h2>
            <p>
              Mix and match individual pieces or pick a ready-made party package — we deliver, style,
              and pack down for you.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '20px',
              marginBottom: '28px',
            }}
          >
            {whatWeDo.map((svc) => (
              <article
                key={svc.id}
                className={`stitched-card tint-${svc.accentColor || 'blush'}`}
                style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      marginBottom: '14px',
                    }}
                  >
                    <span
                      style={{
                        width: '46px',
                        height: '46px',
                        borderRadius: '16px',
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
                      style={{
                        fontWeight: 800,
                        fontSize: '0.86rem',
                        padding: '4px 12px',
                        borderRadius: '999px',
                        background: 'var(--surface)',
                        border: '1.5px dashed var(--stitch-color)',
                      }}
                    >
                      {svc.priceLabel}
                    </span>
                  </div>

                  <h3 className="font-heading" style={{ fontSize: '1.25rem', marginBottom: '8px' }}>
                    {svc.name}
                  </h3>
                  <p style={{ color: 'var(--muted)', margin: '0 0 14px', fontSize: '0.96rem' }}>
                    {svc.shortDesc}
                  </p>
                </div>

                <Link
                  to={`/book?service=${encodeURIComponent(svc.name)}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontWeight: 800,
                    fontSize: '0.92rem',
                    textDecoration: 'none',
                  }}
                >
                  Request this look <ArrowRight size={15} />
                </Link>
              </article>
            ))}
          </div>

          <div style={{ textAlign: 'center' }}>
            <Link to="/services" className="btn btn-soft">
              View all services &amp; packages
              <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </section>

      <ScallopedDivider fill="var(--bg-alt)" />

      {/* HOW BOOKING WORKS */}
      <section className="section-band section-band--alt">
        <div className="container">
          <div className="section-header">
            <span className="pill-badge" style={{ marginBottom: '10px' }}>
              Easy As Tea &amp; Cake
            </span>
            <h2>How booking works in 3 simple steps</h2>
            <p>Designed to be effortless on your phone — no long forms or tricky quotes.</p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
              gap: '20px',
            }}
          >
            {[
              {
                step: '1',
                title: 'Pick your date & vibe',
                desc: 'Tap your celebration type, party date, and favorite pastel color palette.',
                tint: 'tint-blush',
              },
              {
                step: '2',
                title: 'Send your 2-min request',
                desc: 'Share your name and phone or Messenger handle. Carl confirms availability quickly.',
                tint: 'tint-lavender',
              },
              {
                step: '3',
                title: 'We bring the magic',
                desc: 'On event day we deliver, style your glowing arch & balloons, and pack down after.',
                tint: 'tint-butter',
              },
            ].map((item) => (
              <div key={item.step} className={`stitched-card ${item.tint}`}>
                <div
                  className="font-heading"
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '50%',
                    background: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-text)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.2rem',
                    fontWeight: 700,
                    marginBottom: '12px',
                  }}
                >
                  {item.step}
                </div>
                <h3 className="font-heading" style={{ fontSize: '1.25rem', marginBottom: '8px' }}>
                  {item.title}
                </h3>
                <p style={{ color: 'var(--muted)', margin: 0 }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ScallopedDivider fill="var(--bg)" />

      {/* TESTIMONIALS */}
      <section className="section-band">
        <div className="container">
          <div className="section-header">
            <span className="pill-badge" style={{ marginBottom: '10px' }}>
              Sweet Words
            </span>
            <h2>Loved by families &amp; party hosts</h2>
            <p>Kind notes from birthdays, engagements, and christenings we&apos;ve styled.</p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
              gap: '20px',
            }}
          >
            {visibleTestimonials.map((t) => (
              <blockquote
                key={t.id}
                className="stitched-card"
                style={{ margin: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
              >
                <div>
                  <div
                    aria-label={`${t.rating} out of 5 stars`}
                    style={{ display: 'flex', gap: '4px', marginBottom: '12px', color: '#f2b04e' }}
                  >
                    {Array.from({ length: t.rating }).map((_, idx) => (
                      <Star key={idx} size={17} fill="#fde7a6" stroke="#e4a942" />
                    ))}
                  </div>
                  <p style={{ margin: '0 0 16px', fontSize: '0.98rem' }}>
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>
                <footer>
                  <strong className="font-heading" style={{ display: 'block', fontSize: '1.05rem' }}>
                    {t.author}
                  </strong>
                  <span style={{ fontSize: '0.86rem', color: 'var(--muted)' }}>{t.eventType}</span>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL BOOKING CTA */}
      <section className="section-band" style={{ paddingTop: '16px' }}>
        <div className="container">
          <div
            className="stitched-card tint-peach"
            style={{
              textAlign: 'center',
              padding: '40px 24px',
              boxShadow: 'var(--glow-shadow)',
            }}
          >
            <h2 style={{ fontSize: 'clamp(1.7rem, 3.8vw, 2.4rem)', marginBottom: '10px' }}>
              {settings.ctaHeadline}
            </h2>
            <p
              style={{
                color: 'var(--muted)',
                maxWidth: '520px',
                margin: '0 auto 24px',
                fontSize: '1.05rem',
              }}
            >
              {settings.ctaSubheadline}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '12px' }}>
              <Link to="/book" className="btn btn-glow">
                <CalendarHeart size={19} />
                Book your event
              </Link>
              {settings.messengerUrl && (
                <a
                  href={settings.messengerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-soft"
                >
                  <MessageCircle size={18} />
                  Message on Messenger
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      <GalleryLightbox
        items={displayGallery}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={(next) => setLightboxIndex(next)}
      />

      <style>{`
        .hero-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 32px;
          align-items: center;
        }
        .hero-mascot {
          margin-left: -46px;
          margin-bottom: -6px;
          z-index: 3;
          filter: drop-shadow(0 8px 14px rgba(91, 58, 52, 0.14));
        }
        @media (min-width: 860px) {
          .hero-grid {
            grid-template-columns: 1.08fr 0.92fr;
            gap: 28px;
          }
        }
      `}</style>
    </div>
  );
}
