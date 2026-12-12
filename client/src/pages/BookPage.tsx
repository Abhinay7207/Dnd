import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CalendarHeart,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  MessageCircle,
} from 'lucide-react';
import { api } from '../api';
import type { Booking, ServiceItem, SiteSettings } from '../types';
import { TeddyMascot } from '../components/TeddyMascot';

interface BookPageProps {
  settings: SiteSettings;
  services: ServiceItem[];
}

const EVENT_TYPES = [
  'Birthdays',
  'Weddings & Engagements',
  'Christenings',
  "Kids' Parties",
  'Christmas & Special Events',
];

const PALETTES = ['Blush & Cream', 'Lavender & Pink', 'Peach & Gold', 'Pastel Rainbow', 'Custom'];

export function BookPage({ settings, services }: BookPageProps) {
  const [searchParams] = useSearchParams();

  const [eventType, setEventType] = useState<string>(
    EVENT_TYPES.includes(searchParams.get('eventType') || '')
      ? (searchParams.get('eventType') as string)
      : 'Birthdays'
  );
  const [eventDate, setEventDate] = useState('');
  const [selectedServices, setSelectedServices] = useState<string[]>(() => {
    const pre = searchParams.get('service');
    return pre ? [pre] : [];
  });
  const [colorPalette, setColorPalette] = useState('Blush & Cream');
  const [notes, setNotes] = useState(() => {
    const inspo = searchParams.get('inspiration');
    return inspo ? `Similar to "${inspo}"` : '';
  });

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');

  // Optional extras tucked cleanly away so the main form stays simple
  const [showExtras, setShowExtras] = useState(false);
  const [venueArea, setVenueArea] = useState('');
  const [guestCount, setGuestCount] = useState('');
  const [messengerName, setMessengerName] = useState('');
  const [email, setEmail] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<Booking | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const pre = searchParams.get('service');
    if (pre) {
      setSelectedServices((prev) => (prev.includes(pre) ? prev : [...prev, pre]));
    }
  }, [searchParams]);

  function toggleService(name: string) {
    setSelectedServices((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { booking } = await api.createBooking({
        customerName,
        phone,
        email,
        messengerName,
        eventType,
        eventDate,
        venueArea,
        guestCount,
        selectedServices,
        colorPalette,
        notes,
      });
      setConfirmed(booking);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Please check your details and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  function buildMessengerSummary(b: Booking) {
    return [
      `Hi Carl! Booking request ${b.referenceCode}:`,
      `Name: ${b.customerName}`,
      `Phone: ${b.phone}`,
      `Event: ${b.eventType} on ${b.eventDate}`,
      b.selectedServices.length ? `Decor: ${b.selectedServices.join(', ')}` : '',
      b.colorPalette ? `Colors: ${b.colorPalette}` : '',
      b.notes ? `Notes: ${b.notes}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }

  async function handleCopySummary() {
    if (!confirmed) return;
    try {
      await navigator.clipboard.writeText(buildMessengerSummary(confirmed));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  if (confirmed) {
    return (
      <div className="section-band booking-simple" style={{ paddingTop: '36px' }}>
        <div className="container" style={{ maxWidth: '620px' }}>
          <div className="stitched-card tint-butter" style={{ textAlign: 'center', padding: '32px 22px' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
              <CheckCircle2 size={46} color="var(--blush)" />
            </div>

            <span className="pill-badge" style={{ marginBottom: '10px' }}>
              Request #{confirmed.referenceCode}
            </span>

            <h1 style={{ fontSize: 'clamp(1.6rem, 4vw, 2.15rem)', marginBottom: '8px' }}>
              Request Sent, {confirmed.customerName.split(' ')[0]}!
            </h1>
            <p style={{ color: 'var(--muted)', maxWidth: '460px', margin: '0 auto 20px', fontSize: '1rem' }}>
              {settings.bookingTurnaround} No payment is needed right now.
            </p>

            <div
              style={{
                textAlign: 'left',
                background: 'var(--surface)',
                borderRadius: '18px',
                padding: '16px 18px',
                border: '1.5px solid var(--border-soft)',
                marginBottom: '20px',
                display: 'grid',
                gap: '8px',
                fontSize: '0.98rem',
              }}
            >
              <div>
                <strong>Event:</strong> {confirmed.eventType} ({confirmed.eventDate})
              </div>
              {confirmed.selectedServices.length > 0 && (
                <div>
                  <strong>Decor:</strong> {confirmed.selectedServices.join(', ')}
                </div>
              )}
              <div>
                <strong>Contact:</strong> {confirmed.phone}
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '10px' }}>
              <button type="button" className="btn btn-soft btn-sm" onClick={handleCopySummary}>
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? 'Copied!' : 'Copy for Messenger'}
              </button>
              {settings.messengerUrl && (
                <a
                  href={settings.messengerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-glow btn-sm"
                >
                  <MessageCircle size={16} />
                  Open Messenger
                </a>
              )}
              <Link to="/" className="btn btn-ghost btn-sm">
                Back Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="section-band booking-simple" style={{ paddingTop: '28px' }}>
      <div className="container" style={{ maxWidth: '660px' }}>
        {/* Clean compact header with teddy mascot */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            marginBottom: '22px',
            justifyContent: 'center',
            textAlign: 'left',
          }}
        >
          <div style={{ flexShrink: 0 }}>
            <TeddyMascot size={78} withBalloon={false} />
          </div>
          <div>
            <h1 style={{ fontSize: 'clamp(1.7rem, 4.2vw, 2.25rem)', marginBottom: '4px' }}>
              Book Your Event
            </h1>
            <p style={{ color: 'var(--muted)', margin: 0, fontSize: '1rem' }}>
              Quick 1-minute request &bull; No login or payment needed.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="stitched-card" style={{ display: 'grid', gap: '20px' }}>
          {/* 1. Occasion */}
          <div>
            <span className="field-label">1. What are we celebrating? *</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {EVENT_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  className={`choice-chip ${eventType === type ? 'choice-chip--active' : ''}`}
                  aria-pressed={eventType === type}
                  onClick={() => setEventType(type)}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Date */}
          <div>
            <label className="field-label" htmlFor="book-date">
              2. Party Date *
            </label>
            <input
              id="book-date"
              type="date"
              required
              className="field-input"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
            />
          </div>

          {/* 3. Decor */}
          <div>
            <span className="field-label">3. What decor would you like? (optional)</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
              {services.map((svc) => {
                const active = selectedServices.includes(svc.name);
                return (
                  <button
                    key={svc.id}
                    type="button"
                    className={`choice-chip ${active ? 'choice-chip--active' : ''}`}
                    aria-pressed={active}
                    onClick={() => toggleService(svc.name)}
                  >
                    {active && <Check size={15} />}
                    <span>{svc.name}</span>
                  </button>
                );
              })}
            </div>

            <span className="field-label" style={{ fontSize: '0.92rem' }}>
              Color Vibe
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {PALETTES.map((name) => (
                <button
                  key={name}
                  type="button"
                  className={`choice-chip ${colorPalette === name ? 'choice-chip--active' : ''}`}
                  aria-pressed={colorPalette === name}
                  onClick={() => setColorPalette(name)}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>

          {/* 4. Name & Phone */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '14px',
            }}
          >
            <div>
              <label className="field-label" htmlFor="book-name">
                4. Your Name *
              </label>
              <input
                id="book-name"
                type="text"
                required
                className="field-input"
                placeholder="e.g., Hannah"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>

            <div>
              <label className="field-label" htmlFor="book-phone">
                Phone or Messenger *
              </label>
              <input
                id="book-phone"
                type="text"
                required
                className="field-input"
                placeholder="Phone number or FB name"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>

          {/* Short notes */}
          <div>
            <label className="field-label" htmlFor="book-notes">
              Any theme or idea? (optional)
            </label>
            <input
              id="book-notes"
              type="text"
              className="field-input"
              placeholder="e.g., Teddy bear theme, Happy Birthday neon..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {/* Optional extra details toggle */}
          <div>
            <button
              type="button"
              onClick={() => setShowExtras((prev) => !prev)}
              style={{
                background: 'transparent',
                border: 'none',
                padding: '4px 0',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontWeight: 700,
                fontSize: '0.94rem',
                color: 'var(--muted)',
              }}
            >
              {showExtras ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              Add venue, guest count, or email (optional)
            </button>

            {showExtras && (
              <div
                style={{
                  marginTop: '12px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '12px',
                }}
              >
                <div>
                  <label className="field-label" htmlFor="book-venue">
                    Venue / Suburb
                  </label>
                  <input
                    id="book-venue"
                    type="text"
                    className="field-input"
                    placeholder="e.g., Home or hall"
                    value={venueArea}
                    onChange={(e) => setVenueArea(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="book-guests">
                    Approx. Guests
                  </label>
                  <input
                    id="book-guests"
                    type="text"
                    className="field-input"
                    placeholder="e.g., 30"
                    value={guestCount}
                    onChange={(e) => setGuestCount(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="book-messenger">
                    Messenger Name
                  </label>
                  <input
                    id="book-messenger"
                    type="text"
                    className="field-input"
                    placeholder="If replying on FB"
                    value={messengerName}
                    onChange={(e) => setMessengerName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="book-email">
                    Email
                  </label>
                  <input
                    id="book-email"
                    type="email"
                    className="field-input"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
            )}
          </div>

          {error && (
            <div
              role="alert"
              style={{
                padding: '12px 16px',
                borderRadius: '14px',
                background: 'color-mix(in srgb, var(--glow-pink) 24%, var(--surface))',
                border: '2px solid var(--glow-pink)',
                fontWeight: 700,
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn btn-glow"
            style={{ width: '100%', fontSize: '1.1rem', minHeight: '54px' }}
          >
            <CalendarHeart size={20} />
            {submitting ? 'Sending...' : 'Send Booking Request'}
          </button>
        </form>
      </div>
    </div>
  );
}
