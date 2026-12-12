import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  ImagePlus,
  Images,
  Inbox,
  Lock,
  LogOut,
  Moon,
  Pencil,
  Plus,
  RefreshCw,
  Settings as SettingsIcon,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { api } from '../api';
import type {
  Booking,
  BookingStatus,
  GalleryCategory,
  GalleryItem,
  ServiceItem,
  SiteSettings,
  Testimonial,
} from '../types';

interface OwnerPageProps {
  settings: SiteSettings;
  gallery: GalleryItem[];
  services: ServiceItem[];
  testimonials: Testimonial[];
  onRefreshPublicData: () => Promise<void>;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
}

const TOKEN_KEY = 'carls_dnd_owner_token';
const CATEGORIES: GalleryCategory[] = [
  'Birthdays',
  'Weddings & Engagements',
  'Christenings',
  "Kids' Parties",
  'Christmas & Special Events',
];
const STATUS_OPTIONS: { value: BookingStatus; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'completed', label: 'Completed' },
  { value: 'archived', label: 'Archived' },
];

type OwnerTab = 'bookings' | 'events' | 'services' | 'account';

export function OwnerPage({
  settings,
  gallery,
  services,
  testimonials,
  onRefreshPublicData,
  theme = 'light',
  onToggleTheme,
}: OwnerPageProps) {
  const [token, setToken] = useState<string>(() => localStorage.getItem(TOKEN_KEY) || '');
  const [checkingSession, setCheckingSession] = useState(Boolean(token));
  const [pinInput, setPinInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [activeTab, setActiveTab] = useState<OwnerTab>('bookings');
  const [toast, setToast] = useState('');

  // Bookings
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [noteDrafts, setNoteDrafts] = useState<Record<number, string>>({});

  // Simple Event Creator / Editor
  const [showNewEventForm, setShowNewEventForm] = useState(false);
  const [showEventExtras, setShowEventExtras] = useState(false);
  const [eventTitle, setEventTitle] = useState('');
  const [eventCategory, setEventCategory] = useState<GalleryCategory>('Birthdays');
  const [eventDetails, setEventDetails] = useState('');
  const [eventColors, setEventColors] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [eventFiles, setEventFiles] = useState<File[]>([]);
  const [eventUrlInput, setEventUrlInput] = useState('');
  const [eventFeatured, setEventFeatured] = useState(true);
  const [savingEvent, setSavingEvent] = useState(false);

  const [editingEventId, setEditingEventId] = useState<number | null>(null);
  const [editEventDraft, setEditEventDraft] = useState<{
    title: string;
    details: string;
    themeColors: string;
    eventLocation: string;
    category: GalleryCategory;
    featured: boolean;
    existingImages: string[];
    newFiles: File[];
    extraUrls: string;
  } | null>(null);

  // Simple Service / Plan Creator / Editor (with picture!)
  const [showNewServiceForm, setShowNewServiceForm] = useState(false);
  const [svcName, setSvcName] = useState('');
  const [svcPrice, setSvcPrice] = useState('');
  const [svcDesc, setSvcDesc] = useState('');
  const [svcInclusions, setSvcInclusions] = useState('');
  const [svcIsPackage, setSvcIsPackage] = useState(false);
  const [svcAccent, setSvcAccent] = useState('blush');
  const [svcFile, setSvcFile] = useState<File | null>(null);
  const [savingService, setSavingService] = useState(false);

  const [editingServiceId, setEditingServiceId] = useState<number | null>(null);
  const [editServiceDraft, setEditServiceDraft] = useState<{
    name: string;
    priceLabel: string;
    shortDesc: string;
    inclusionsText: string;
    accentColor: string;
    isPackage: boolean;
    currentImageUrl: string;
    newFile: File | null;
  } | null>(null);

  // Testimonials & Account
  const [testAuthor, setTestAuthor] = useState('');
  const [testEvent, setTestEvent] = useState('');
  const [testQuote, setTestQuote] = useState('');
  const [editingTestId, setEditingTestId] = useState<number | null>(null);
  const [editTestDraft, setEditTestDraft] = useState<{
    author: string;
    eventType: string;
    quote: string;
  } | null>(null);

  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(settings);
  const [newPin, setNewPin] = useState('');
  const [liveConnected, setLiveConnected] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 3400);
  }

  const loadBookings = useCallback(async (activeToken: string) => {
    const res = await api.getOwnerBookings(activeToken, 'all', '');
    setBookings(res.bookings);
    const drafts: Record<number, string> = {};
    for (const b of res.bookings) {
      drafts[b.id] = b.ownerNotes || '';
    }
    setNoteDrafts(drafts);
  }, []);

  useEffect(() => {
    if (!token) {
      setCheckingSession(false);
      setLiveConnected(false);
      return;
    }
    let cancelled = false;
    let source: EventSource | null = null;
    let pollTimer: number | null = null;

    api
      .checkOwnerSession(token)
      .then(() => {
        if (cancelled) return;
        setCheckingSession(false);
        loadBookings(token);
        setLiveConnected(true);

        source = new EventSource(`/api/owner/stream?token=${encodeURIComponent(token)}`);
        source.addEventListener('connected', () => {
          if (!cancelled) setLiveConnected(true);
        });
        source.addEventListener('booking_created', (event) => {
          if (cancelled) return;
          try {
            const payload = JSON.parse((event as MessageEvent).data || '{}');
            if (payload.booking) {
              setBookings((prev) => {
                const exists = prev.some((b) => b.id === payload.booking.id);
                return exists ? prev : [payload.booking, ...prev];
              });
              setNoteDrafts((prev) => ({
                ...prev,
                [payload.booking.id]: payload.booking.ownerNotes || '',
              }));
              notify(`New booking request from ${payload.booking.customerName}!`);
            } else {
              loadBookings(token);
            }
          } catch {
            loadBookings(token);
          }
        });
        source.addEventListener('booking_updated', () => {
          if (!cancelled) loadBookings(token);
        });
        source.addEventListener('booking_deleted', () => {
          if (!cancelled) loadBookings(token);
        });
        source.addEventListener('site_updated', () => {
          if (!cancelled) onRefreshPublicData();
        });
        source.onerror = () => {
          // On serverless hosts (Vercel), close SSE and rely on auto-polling below
          source?.close();
        };

        pollTimer = window.setInterval(() => {
          if (!cancelled && document.visibilityState === 'visible') {
            loadBookings(token);
            onRefreshPublicData();
          }
        }, 7000);
      })
      .catch(() => {
        if (!cancelled) {
          localStorage.removeItem(TOKEN_KEY);
          setToken('');
          setCheckingSession(false);
        }
      });

    const onFocus = () => {
      if (!cancelled) {
        loadBookings(token);
        onRefreshPublicData();
      }
    };
    window.addEventListener('focus', onFocus);

    return () => {
      cancelled = true;
      source?.close();
      if (pollTimer !== null) window.clearInterval(pollTimer);
      window.removeEventListener('focus', onFocus);
    };
  }, [token, loadBookings, onRefreshPublicData]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await api.ownerLogin(pinInput);
      localStorage.setItem(TOKEN_KEY, res.token);
      setToken(res.token);
      setPinInput('');
      await loadBookings(res.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Incorrect PIN.');
    }
  }

  async function handleLogout() {
    try {
      if (token) await api.ownerLogout(token);
    } catch {
      // ignore
    }
    localStorage.removeItem(TOKEN_KEY);
    setToken('');
  }

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${b.referenceCode} ${b.customerName} ${b.phone} ${b.eventType} ${b.eventDate} ${b.venueArea} ${b.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookings, statusFilter, searchQuery]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: bookings.length };
    for (const opt of STATUS_OPTIONS) counts[opt.value] = 0;
    for (const b of bookings) {
      counts[b.status] = (counts[b.status] || 0) + 1;
    }
    return counts;
  }, [bookings]);

  async function handleStatusChange(id: number, status: BookingStatus) {
    const { booking } = await api.updateOwnerBooking(token, id, { status });
    setBookings((prev) => prev.map((b) => (b.id === id ? booking : b)));
    notify(`Marked ${booking.referenceCode} as ${status}.`);
  }

  async function handleSaveNote(id: number) {
    const { booking } = await api.updateOwnerBooking(token, id, {
      ownerNotes: noteDrafts[id] ?? '',
    });
    setBookings((prev) => prev.map((b) => (b.id === id ? booking : b)));
    notify(`Saved note for ${booking.referenceCode}.`);
  }

  async function handleDeleteBooking(b: Booking) {
    if (!window.confirm(`Delete booking ${b.referenceCode} (${b.customerName})?`)) return;
    await api.deleteOwnerBooking(token, b.id);
    setBookings((prev) => prev.filter((item) => item.id !== b.id));
    notify(`Deleted booking ${b.referenceCode}.`);
  }

  function exportBookingsCsv() {
    const headers = [
      'Reference',
      'Status',
      'Submitted At',
      'Customer Name',
      'Phone',
      'Messenger',
      'Email',
      'Event Type',
      'Event Date',
      'Venue / Suburb',
      'Approx. Guests',
      'Color Vibe',
      'Decor Selected',
      'Customer Notes',
      'Owner Notes',
    ];
    const escape = (val: string) => `"${String(val || '').replace(/"/g, '""')}"`;
    const rows = filteredBookings.map((b) =>
      [
        b.referenceCode,
        b.status,
        b.createdAt,
        b.customerName,
        b.phone,
        b.messengerName,
        b.email,
        b.eventType,
        b.eventDate,
        b.venueArea,
        b.guestCount,
        b.colorPalette,
        b.selectedServices.join('; '),
        b.notes,
        b.ownerNotes,
      ]
        .map(escape)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `carls-dnd-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  // Events CRUD
  async function handleCreateEvent(e: FormEvent) {
    e.preventDefault();
    setSavingEvent(true);
    try {
      const formData = new FormData();
      formData.append('title', eventTitle);
      formData.append('caption', eventDetails.slice(0, 120));
      formData.append('details', eventDetails);
      formData.append('themeColors', eventColors);
      formData.append('eventLocation', eventLocation);
      formData.append('category', eventCategory);
      formData.append('featured', String(eventFeatured));
      if (eventUrlInput.trim()) formData.append('imageUrl', eventUrlInput);
      for (const file of eventFiles) formData.append('images', file);
      await api.createGalleryItem(token, formData);
      setEventTitle('');
      setEventDetails('');
      setEventColors('');
      setEventLocation('');
      setEventFiles([]);
      setEventUrlInput('');
      setShowNewEventForm(false);
      await onRefreshPublicData();
      notify('New event added to your gallery!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Please select at least one photo.');
    } finally {
      setSavingEvent(false);
    }
  }

  function startEditingEvent(item: GalleryItem) {
    setShowNewEventForm(false);
    setEditingEventId(item.id);
    setEditEventDraft({
      title: item.title,
      details: item.details || item.caption || '',
      themeColors: item.themeColors || '',
      eventLocation: item.eventLocation || '',
      category: item.category,
      featured: item.featured,
      existingImages: item.images && item.images.length > 0 ? item.images : [item.imageUrl],
      newFiles: [],
      extraUrls: '',
    });
    window.scrollTo({ top: 120, behavior: 'smooth' });
  }

  async function handleSaveEditedEvent(e: FormEvent) {
    e.preventDefault();
    if (!editingEventId || !editEventDraft) return;
    setSavingEvent(true);
    try {
      const formData = new FormData();
      formData.append('title', editEventDraft.title);
      formData.append('caption', editEventDraft.details.slice(0, 120));
      formData.append('details', editEventDraft.details);
      formData.append('themeColors', editEventDraft.themeColors);
      formData.append('eventLocation', editEventDraft.eventLocation);
      formData.append('category', editEventDraft.category);
      formData.append('featured', String(editEventDraft.featured));
      formData.append('existingImages', JSON.stringify(editEventDraft.existingImages));
      if (editEventDraft.extraUrls.trim()) formData.append('imageUrl', editEventDraft.extraUrls);
      for (const file of editEventDraft.newFiles) formData.append('images', file);
      await api.updateGalleryItem(token, editingEventId, formData);
      setEditingEventId(null);
      setEditEventDraft(null);
      await onRefreshPublicData();
      notify('Saved event photos and details!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update event.');
    } finally {
      setSavingEvent(false);
    }
  }

  async function handleDeleteGallery(item: GalleryItem) {
    if (!window.confirm(`Remove "${item.title}"?`)) return;
    await api.deleteGalleryItem(token, item.id);
    if (editingEventId === item.id) {
      setEditingEventId(null);
      setEditEventDraft(null);
    }
    await onRefreshPublicData();
    notify('Event removed.');
  }

  // Services / Plans CRUD (with photo!)
  async function handleAddService(e: FormEvent) {
    e.preventDefault();
    setSavingService(true);
    try {
      const formData = new FormData();
      formData.append('name', svcName);
      formData.append('priceLabel', svcPrice || 'Custom quote');
      formData.append('shortDesc', svcDesc);
      formData.append('inclusions', svcInclusions);
      formData.append('accentColor', svcAccent);
      formData.append('isPackage', String(svcIsPackage));
      formData.append('iconName', svcIsPackage ? 'crown' : 'sparkles');
      if (svcFile) formData.append('image', svcFile);
      await api.createService(token, formData);
      setSvcName('');
      setSvcPrice('');
      setSvcDesc('');
      setSvcInclusions('');
      setSvcFile(null);
      setShowNewServiceForm(false);
      await onRefreshPublicData();
      notify('Added new service & photo!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not add service.');
    } finally {
      setSavingService(false);
    }
  }

  function startEditingService(svc: ServiceItem) {
    setShowNewServiceForm(false);
    setEditingServiceId(svc.id);
    setEditServiceDraft({
      name: svc.name,
      priceLabel: svc.priceLabel,
      shortDesc: svc.shortDesc,
      inclusionsText: (svc.inclusions || []).join('\n'),
      accentColor: svc.accentColor || 'blush',
      isPackage: svc.isPackage,
      currentImageUrl: svc.imageUrl || '',
      newFile: null,
    });
    window.scrollTo({ top: 120, behavior: 'smooth' });
  }

  async function handleSaveEditedService(e: FormEvent) {
    e.preventDefault();
    if (!editingServiceId || !editServiceDraft) return;
    setSavingService(true);
    try {
      const formData = new FormData();
      formData.append('name', editServiceDraft.name);
      formData.append('priceLabel', editServiceDraft.priceLabel);
      formData.append('shortDesc', editServiceDraft.shortDesc);
      formData.append('inclusions', editServiceDraft.inclusionsText);
      formData.append('accentColor', editServiceDraft.accentColor);
      formData.append('isPackage', String(editServiceDraft.isPackage));
      if (editServiceDraft.newFile) {
        formData.append('image', editServiceDraft.newFile);
      }
      await api.updateService(token, editingServiceId, formData);
      setEditingServiceId(null);
      setEditServiceDraft(null);
      await onRefreshPublicData();
      notify('Saved picture, price & description!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save changes.');
    } finally {
      setSavingService(false);
    }
  }

  async function handleDeleteService(svc: ServiceItem) {
    if (!window.confirm(`Delete "${svc.name}"?`)) return;
    await api.deleteService(token, svc.id);
    if (editingServiceId === svc.id) {
      setEditingServiceId(null);
      setEditServiceDraft(null);
    }
    await onRefreshPublicData();
    notify('Service removed.');
  }

  // Testimonials CRUD
  async function handleAddTestimonial(e: FormEvent) {
    e.preventDefault();
    await api.createTestimonial(token, {
      author: testAuthor,
      eventType: testEvent,
      quote: testQuote,
      rating: 5,
      featured: true,
    });
    setTestAuthor('');
    setTestEvent('');
    setTestQuote('');
    await onRefreshPublicData();
    notify('Added review!');
  }

  async function handleSaveEditedTestimonial(e: FormEvent) {
    e.preventDefault();
    if (!editingTestId || !editTestDraft) return;
    await api.updateTestimonial(token, editingTestId, editTestDraft);
    setEditingTestId(null);
    setEditTestDraft(null);
    await onRefreshPublicData();
    notify('Updated review!');
  }

  async function handleDeleteTestimonial(t: Testimonial) {
    if (!window.confirm(`Remove review from ${t.author}?`)) return;
    await api.deleteTestimonial(token, t.id);
    await onRefreshPublicData();
    notify('Review removed.');
  }

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    await api.updateSettings(token, {
      ...settingsDraft,
      ...(newPin.trim().length >= 4 ? { newPin: newPin.trim() } : {}),
    });
    setNewPin('');
    await onRefreshPublicData();
    notify('Saved account & website settings!');
  }

  async function handleAvatarUpload(file: File | null) {
    if (!file) return;
    setUploadingAvatar(true);
    try {
      await api.uploadOwnerAvatar(token, file);
      await onRefreshPublicData();
      notify('Updated profile photo!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not upload profile photo.');
    } finally {
      setUploadingAvatar(false);
    }
  }

  if (checkingSession) {
    return (
      <div className="container" style={{ padding: '64px 18px', textAlign: 'center' }}>
        <p>Opening Owner Account...</p>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="section-band booking-simple" style={{ paddingTop: '48px' }}>
        <div className="container" style={{ maxWidth: '450px' }}>
          <div className="stitched-card tint-lavender" style={{ textAlign: 'center' }}>
            <div
              style={{
                width: '58px',
                height: '58px',
                borderRadius: '50%',
                background: 'var(--surface)',
                border: '2px dashed var(--stitch-color)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '12px',
              }}
            >
              <Lock size={24} />
            </div>
            <h1 style={{ fontSize: '1.75rem', marginBottom: '8px' }}>Owner Login</h1>
            <p style={{ color: 'var(--muted)', marginBottom: '20px', fontSize: '0.96rem' }}>
              For {settings.ownerName || 'Carl'} only — sign in to check bookings, add new events,
              or update service photos &amp; prices.
            </p>

            <form onSubmit={handleLogin} style={{ display: 'grid', gap: '12px', textAlign: 'left' }}>
              <div>
                <label className="field-label" htmlFor="owner-pin">
                  Owner PIN
                </label>
                <input
                  id="owner-pin"
                  type="password"
                  inputMode="numeric"
                  required
                  className="field-input"
                  placeholder="Enter your private PIN"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                />
              </div>

              {authError && (
                <p role="alert" style={{ color: '#c83e5d', fontWeight: 700, margin: 0 }}>
                  {authError}
                </p>
              )}

              <button type="submit" className="btn btn-glow" style={{ width: '100%' }}>
                Sign In
              </button>
            </form>

            <div style={{ marginTop: '16px' }}>
              <Link to="/" style={{ fontSize: '0.9rem', fontWeight: 700 }}>
                &larr; Back to Carl&apos;s D&amp;D Website
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="section-band booking-simple" style={{ paddingTop: '24px' }}>
      <div className="container">
        {/* CARL PROFILE BAR */}
        <div
          className="stitched-card stitched-card--compact tint-lavender"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            marginBottom: '20px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                overflow: 'hidden',
                background: 'linear-gradient(135deg, var(--blush), var(--butter))',
                border: '3px solid var(--surface)',
                boxShadow: '0 6px 16px rgba(91,58,52,0.14)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.5rem',
                fontWeight: 800,
                color: '#5b3a34',
                flexShrink: 0,
              }}
            >
              {settings.ownerAvatarUrl ? (
                <img
                  src={settings.ownerAvatarUrl}
                  alt={settings.ownerName || 'Carl'}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                (settings.ownerName || 'Carl').slice(0, 1).toUpperCase()
              )}
            </div>

            <div>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
                <h1 style={{ fontSize: 'clamp(1.35rem, 3.2vw, 1.8rem)', margin: 0 }}>
                  {settings.ownerName || 'Carl'}
                </h1>
                <span className="pill-badge" style={{ fontSize: '0.78rem', padding: '3px 10px' }}>
                  Owner &bull; {settings.businessName}
                </span>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    fontSize: '0.8rem',
                    fontWeight: 800,
                    color: liveConnected ? '#2d7a4f' : 'var(--muted)',
                    background: 'var(--surface)',
                    padding: '3px 10px',
                    borderRadius: '999px',
                    border: '1px solid var(--border-soft)',
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      background: liveConnected ? '#38b26b' : '#d6a461',
                    }}
                  />
                  {liveConnected ? 'Live Sync On' : 'Connecting'}
                </span>
              </div>

              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--muted)', fontWeight: 700 }}>
                {bookings.length} Booking{bookings.length === 1 ? '' : 's'} &bull; {gallery.length}{' '}
                Events &bull; {services.length} Services
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="btn btn-soft btn-sm"
            >
              <ExternalLink size={14} />
              View Customer Site
            </a>
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => setActiveTab('account')}
            >
              <Pencil size={14} />
              Edit Profile
            </button>
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Toggle dark mode"
                className="btn btn-ghost btn-sm"
                style={{ padding: '0 12px' }}
              >
                {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
              </button>
            )}
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => {
                loadBookings(token);
                onRefreshPublicData();
                notify('Synced latest bookings and site updates.');
              }}
            >
              <RefreshCw size={15} />
              Refresh
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
              <LogOut size={16} />
              Sign Out
            </button>
          </div>
        </div>

        {toast && (
          <div
            role="status"
            style={{
              padding: '12px 18px',
              borderRadius: '16px',
              background: 'color-mix(in srgb, var(--butter) 75%, var(--surface))',
              border: '2px dashed var(--stitch-color)',
              fontWeight: 700,
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Check size={17} />
            {toast}
          </div>
        )}

        {/* Simple 4-tab bar */}
        <div
          role="tablist"
          aria-label="Owner sections"
          style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '22px' }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'bookings'}
            className={`choice-chip ${activeTab === 'bookings' ? 'choice-chip--active' : ''}`}
            onClick={() => setActiveTab('bookings')}
          >
            <Inbox size={16} />
            Bookings ({statusCounts.new || 0} new)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'events'}
            className={`choice-chip ${activeTab === 'events' ? 'choice-chip--active' : ''}`}
            onClick={() => setActiveTab('events')}
          >
            <ImagePlus size={16} />
            My Events ({gallery.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'services'}
            className={`choice-chip ${activeTab === 'services' ? 'choice-chip--active' : ''}`}
            onClick={() => setActiveTab('services')}
          >
            <Sparkles size={16} />
            Services &amp; Prices ({services.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'account'}
            className={`choice-chip ${activeTab === 'account' ? 'choice-chip--active' : ''}`}
            onClick={() => setActiveTab('account')}
          >
            <SettingsIcon size={16} />
            Account &amp; Site
          </button>
        </div>

        {/* TAB 1: BOOKINGS */}
        {activeTab === 'bookings' && (
          <div style={{ display: 'grid', gap: '16px' }}>
            <div className="stitched-card stitched-card--compact">
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  marginBottom: '10px',
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  <button
                    type="button"
                    className={`choice-chip ${statusFilter === 'all' ? 'choice-chip--active' : ''}`}
                    onClick={() => setStatusFilter('all')}
                  >
                    All ({statusCounts.all})
                  </button>
                  {STATUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`choice-chip ${statusFilter === opt.value ? 'choice-chip--active' : ''}`}
                      onClick={() => setStatusFilter(opt.value)}
                    >
                      {opt.label} ({statusCounts[opt.value] || 0})
                    </button>
                  ))}
                </div>

                <button type="button" className="btn btn-soft btn-sm" onClick={exportBookingsCsv}>
                  <Download size={15} />
                  Export CSV
                </button>
              </div>

              <input
                type="search"
                className="field-input"
                placeholder="Search customer name, phone, or date..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search bookings"
              />
            </div>

            {filteredBookings.length === 0 ? (
              <div className="stitched-card" style={{ textAlign: 'center', padding: '32px 20px' }}>
                <p style={{ color: 'var(--muted)', margin: 0 }}>
                  No booking requests yet — when a customer books on your site, it will appear right here.
                </p>
              </div>
            ) : (
              filteredBookings.map((b) => (
                <article key={b.id} className="stitched-card">
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '12px',
                      marginBottom: '10px',
                    }}
                  >
                    <div>
                      <span className="pill-badge" style={{ marginBottom: '6px' }}>
                        {b.referenceCode} &bull; {b.eventType} &bull; {b.eventDate}
                      </span>
                      <h2 style={{ fontSize: '1.3rem', margin: 0 }}>{b.customerName}</h2>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <select
                        aria-label={`Status for ${b.customerName}`}
                        className="field-select"
                        style={{ minWidth: '140px', minHeight: '42px', padding: '6px 12px' }}
                        value={b.status}
                        onChange={(e) => handleStatusChange(b.id, e.target.value as BookingStatus)}
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        aria-label={`Delete booking ${b.referenceCode}`}
                        onClick={() => handleDeleteBooking(b)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
                      gap: '10px',
                      marginBottom: '12px',
                      fontSize: '0.95rem',
                      padding: '12px 14px',
                      borderRadius: '14px',
                      background: 'var(--surface-soft)',
                      border: '1.5px dashed var(--stitch-color)',
                    }}
                  >
                    <div>
                      <strong>Phone / Contact:</strong>{' '}
                      <a href={`tel:${b.phone.replace(/\s+/g, '')}`}>{b.phone}</a>
                    </div>
                    <div>
                      <strong>Messenger Name:</strong> {b.messengerName || '—'}
                    </div>
                    <div>
                      <strong>Email:</strong>{' '}
                      {b.email ? <a href={`mailto:${b.email}`}>{b.email}</a> : '—'}
                    </div>
                    <div>
                      <strong>Venue / Suburb:</strong> {b.venueArea || '—'}
                    </div>
                    <div>
                      <strong>Approx. Guests:</strong> {b.guestCount || '—'}
                    </div>
                    <div>
                      <strong>Color Vibe:</strong> {b.colorPalette || '—'}
                    </div>
                    <div>
                      <strong>Submitted:</strong>{' '}
                      {b.createdAt ? new Date(b.createdAt).toLocaleString() : '—'}
                    </div>
                  </div>

                  <div style={{ marginBottom: '10px', fontSize: '0.95rem' }}>
                    <strong>Decor &amp; Packages Requested:</strong>{' '}
                    {b.selectedServices.length > 0 ? b.selectedServices.join(', ') : 'None selected'}
                  </div>

                  <div
                    style={{
                      margin: '0 0 12px',
                      padding: '10px 14px',
                      borderRadius: '14px',
                      background: 'var(--surface-soft)',
                      border: '1px dashed var(--stitch-color)',
                      fontSize: '0.95rem',
                    }}
                  >
                    <strong>Customer Notes / Theme Ideas:</strong>{' '}
                    {b.notes || 'No extra notes provided.'}
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                    <input
                      type="text"
                      className="field-input"
                      style={{ flex: '1 1 220px', minHeight: '42px' }}
                      placeholder="Write your own note (e.g., quoted $390, paid deposit)..."
                      value={noteDrafts[b.id] ?? ''}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [b.id]: e.target.value }))
                      }
                    />
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      onClick={() => handleSaveNote(b.id)}
                    >
                      Save Note
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        )}

        {/* TAB 2: MY EVENTS (SIMPLE UPLOAD + EDIT) */}
        {activeTab === 'events' && (
          <div style={{ display: 'grid', gap: '20px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
              <p style={{ margin: 0, color: 'var(--muted)' }}>
                Upload photos of your setups or tap <strong>Edit</strong> on any event below.
              </p>
              <button
                type="button"
                className="btn btn-glow btn-sm"
                onClick={() => {
                  setEditingEventId(null);
                  setEditEventDraft(null);
                  setShowNewEventForm((prev) => !prev);
                }}
              >
                {showNewEventForm ? <X size={16} /> : <Plus size={16} />}
                {showNewEventForm ? 'Close' : 'Add New Event'}
              </button>
            </div>

            {showNewEventForm && (
              <form onSubmit={handleCreateEvent} className="stitched-card tint-blush" style={{ display: 'grid', gap: '14px' }}>
                <h2 style={{ fontSize: '1.3rem', margin: 0 }}>Upload New Event</h2>

                <div>
                  <label className="field-label" htmlFor="evt-files">
                    1. Pick Photos (you can select 1 or more) *
                  </label>
                  <input
                    id="evt-files"
                    type="file"
                    accept="image/*"
                    multiple
                    className="field-input"
                    style={{ padding: '8px 12px' }}
                    onChange={(e) => setEventFiles(Array.from(e.target.files || []))}
                  />
                  {eventFiles.length > 0 && (
                    <p style={{ fontSize: '0.86rem', margin: '6px 0 0', fontWeight: 700 }}>
                      {eventFiles.length} photo{eventFiles.length > 1 ? 's' : ''} chosen
                    </p>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
                  <div>
                    <label className="field-label" htmlFor="evt-title">
                      2. Event Name *
                    </label>
                    <input
                      id="evt-title"
                      required
                      className="field-input"
                      placeholder="e.g., Mia's Pink Teddy Birthday"
                      value={eventTitle}
                      onChange={(e) => setEventTitle(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="evt-cat">
                      3. Event Type
                    </label>
                    <select
                      id="evt-cat"
                      className="field-select"
                      value={eventCategory}
                      onChange={(e) => setEventCategory(e.target.value as GalleryCategory)}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="field-label" htmlFor="evt-details">
                    4. Describe This Event &amp; Decor
                  </label>
                  <textarea
                    id="evt-details"
                    className="field-textarea"
                    placeholder="What did you set up? (e.g., Pink glowing arch, balloon garland, teddy cutout, cake plinth...)"
                    value={eventDetails}
                    onChange={(e) => setEventDetails(e.target.value)}
                  />
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setShowEventExtras((p) => !p)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontWeight: 700,
                      color: 'var(--muted)',
                    }}
                  >
                    {showEventExtras ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    Optional: add colors, venue, or image link
                  </button>

                  {showEventExtras && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px', marginTop: '10px' }}>
                      <input
                        className="field-input"
                        placeholder="Theme colors (e.g. Blush & Gold)"
                        value={eventColors}
                        onChange={(e) => setEventColors(e.target.value)}
                      />
                      <input
                        className="field-input"
                        placeholder="Venue / area"
                        value={eventLocation}
                        onChange={(e) => setEventLocation(e.target.value)}
                      />
                      <input
                        className="field-input"
                        placeholder="Or paste photo link (https://...)"
                        value={eventUrlInput}
                        onChange={(e) => setEventUrlInput(e.target.value)}
                      />
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
                    <input
                      type="checkbox"
                      checked={eventFeatured}
                      onChange={(e) => setEventFeatured(e.target.checked)}
                    />
                    Show on Home page
                  </label>
                  <button type="submit" disabled={savingEvent} className="btn btn-glow btn-sm">
                    <Upload size={16} />
                    {savingEvent ? 'Saving...' : 'Save New Event'}
                  </button>
                </div>
              </form>
            )}

            {editingEventId !== null && editEventDraft && (
              <form onSubmit={handleSaveEditedEvent} className="stitched-card tint-butter" style={{ display: 'grid', gap: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                  <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Edit Event: {editEventDraft.title}</h2>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      setEditingEventId(null);
                      setEditEventDraft(null);
                    }}
                  >
                    <X size={16} />
                    Close
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
                  <div>
                    <label className="field-label" htmlFor="edit-evt-title">Event Name *</label>
                    <input
                      id="edit-evt-title"
                      required
                      className="field-input"
                      value={editEventDraft.title}
                      onChange={(e) => setEditEventDraft({ ...editEventDraft, title: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="edit-evt-cat">Event Type</label>
                    <select
                      id="edit-evt-cat"
                      className="field-select"
                      value={editEventDraft.category}
                      onChange={(e) =>
                        setEditEventDraft({ ...editEventDraft, category: e.target.value as GalleryCategory })
                      }
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="field-label" htmlFor="edit-evt-details">Description</label>
                  <textarea
                    id="edit-evt-details"
                    className="field-textarea"
                    value={editEventDraft.details}
                    onChange={(e) => setEditEventDraft({ ...editEventDraft, details: e.target.value })}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px' }}>
                  <div>
                    <label className="field-label" htmlFor="edit-evt-colors">Theme Colors</label>
                    <input
                      id="edit-evt-colors"
                      className="field-input"
                      value={editEventDraft.themeColors}
                      onChange={(e) => setEditEventDraft({ ...editEventDraft, themeColors: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="edit-evt-loc">Venue / Setting</label>
                    <input
                      id="edit-evt-loc"
                      className="field-input"
                      value={editEventDraft.eventLocation}
                      onChange={(e) => setEditEventDraft({ ...editEventDraft, eventLocation: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <span className="field-label">Photos ({editEventDraft.existingImages.length})</span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '10px' }}>
                    {editEventDraft.existingImages.map((url, idx) => (
                      <div
                        key={url + idx}
                        style={{
                          position: 'relative',
                          width: '86px',
                          height: '86px',
                          borderRadius: '14px',
                          overflow: 'hidden',
                          border: '2px solid var(--border-soft)',
                        }}
                      >
                        <img src={url} alt={`Photo ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        {editEventDraft.existingImages.length > 1 && (
                          <button
                            type="button"
                            aria-label="Remove photo"
                            onClick={() =>
                              setEditEventDraft({
                                ...editEventDraft,
                                existingImages: editEventDraft.existingImages.filter((_, i) => i !== idx),
                              })
                            }
                            style={{
                              position: 'absolute',
                              top: '4px',
                              right: '4px',
                              width: '24px',
                              height: '24px',
                              borderRadius: '50%',
                              border: 'none',
                              background: 'rgba(91,58,52,0.85)',
                              color: '#fff',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <X size={13} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <label className="field-label" htmlFor="edit-evt-files">
                    Upload More Photos
                  </label>
                  <input
                    id="edit-evt-files"
                    type="file"
                    accept="image/*"
                    multiple
                    className="field-input"
                    style={{ padding: '8px 12px' }}
                    onChange={(e) =>
                      setEditEventDraft({ ...editEventDraft, newFiles: Array.from(e.target.files || []) })
                    }
                  />
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
                    <input
                      type="checkbox"
                      checked={editEventDraft.featured}
                      onChange={(e) => setEditEventDraft({ ...editEventDraft, featured: e.target.checked })}
                    />
                    Show on Home page
                  </label>
                  <button type="submit" disabled={savingEvent} className="btn btn-glow btn-sm">
                    <Check size={16} />
                    {savingEvent ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '18px' }}>
              {gallery.map((item) => {
                const count = item.images?.length || 1;
                return (
                  <div key={item.id} className="stitched-card stitched-card--compact">
                    <div
                      style={{
                        position: 'relative',
                        borderRadius: '14px',
                        overflow: 'hidden',
                        aspectRatio: '4 / 3',
                        marginBottom: '10px',
                        background: 'var(--bg)',
                      }}
                    >
                      <img src={item.imageUrl} alt={item.altText} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <span
                        style={{
                          position: 'absolute',
                          top: '8px',
                          right: '8px',
                          padding: '3px 9px',
                          borderRadius: '999px',
                          background: 'rgba(255,249,246,0.94)',
                          color: '#5b3a34',
                          fontSize: '0.75rem',
                          fontWeight: 800,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <Images size={12} />
                        {count}
                      </span>
                    </div>

                    <h3 style={{ fontSize: '1.1rem', marginBottom: '2px' }}>{item.title}</h3>
                    <p style={{ fontSize: '0.84rem', color: 'var(--muted)', margin: '0 0 10px' }}>
                      {item.category}
                    </p>

                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                      <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        style={{ flex: 1 }}
                        onClick={() => startEditingEvent(item)}
                      >
                        <Pencil size={14} />
                        Edit &amp; Photos
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        aria-label={`Delete ${item.title}`}
                        onClick={() => handleDeleteGallery(item)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: SERVICES & PRICES (WITH PHOTO UPLOAD + SIMPLE EDIT) */}
        {activeTab === 'services' && (
          <div style={{ display: 'grid', gap: '20px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
              <p style={{ margin: 0, color: 'var(--muted)' }}>
                Upload new decor services or tap <strong>Edit Pic &amp; Price</strong> on any existing service.
              </p>
              <button
                type="button"
                className="btn btn-glow btn-sm"
                onClick={() => {
                  setEditingServiceId(null);
                  setEditServiceDraft(null);
                  setShowNewServiceForm((prev) => !prev);
                }}
              >
                {showNewServiceForm ? <X size={16} /> : <Plus size={16} />}
                {showNewServiceForm ? 'Close' : 'Add New Service / Plan'}
              </button>
            </div>

            {showNewServiceForm && (
              <form onSubmit={handleAddService} className="stitched-card tint-lavender" style={{ display: 'grid', gap: '14px' }}>
                <h2 style={{ fontSize: '1.3rem', margin: 0 }}>Add New Service or Plan</h2>

                <div>
                  <label className="field-label" htmlFor="svc-file">
                    1. Upload Photo of This Decor Work (optional)
                  </label>
                  <input
                    id="svc-file"
                    type="file"
                    accept="image/*"
                    className="field-input"
                    style={{ padding: '8px 12px' }}
                    onChange={(e) => setSvcFile(e.target.files?.[0] || null)}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                  <div>
                    <label className="field-label" htmlFor="svc-name">2. Service / Plan Name *</label>
                    <input
                      id="svc-name"
                      required
                      className="field-input"
                      placeholder="e.g., Pastel Arch & Teddy Set"
                      value={svcName}
                      onChange={(e) => setSvcName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="svc-price">3. Price *</label>
                    <input
                      id="svc-price"
                      required
                      className="field-input"
                      placeholder="e.g., $280 or From $180"
                      value={svcPrice}
                      onChange={(e) => setSvcPrice(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="svc-accent">Card Color</label>
                    <select
                      id="svc-accent"
                      className="field-select"
                      value={svcAccent}
                      onChange={(e) => setSvcAccent(e.target.value)}
                    >
                      <option value="blush">Blush Pink</option>
                      <option value="lavender">Lavender</option>
                      <option value="peach">Peach</option>
                      <option value="butter">Butter Yellow</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="field-label" htmlFor="svc-desc">4. Description</label>
                  <textarea
                    id="svc-desc"
                    className="field-textarea"
                    placeholder="Explain what this includes and why customers love it..."
                    value={svcDesc}
                    onChange={(e) => setSvcDesc(e.target.value)}
                  />
                </div>

                <div>
                  <label className="field-label" htmlFor="svc-inc">Bullet Points (optional, one per line)</label>
                  <textarea
                    id="svc-inc"
                    className="field-textarea"
                    style={{ minHeight: '64px' }}
                    placeholder={'2m glowing arch\nBalloon garland\nDelivery & setup'}
                    value={svcInclusions}
                    onChange={(e) => setSvcInclusions(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
                    <input
                      type="checkbox"
                      checked={svcIsPackage}
                      onChange={(e) => setSvcIsPackage(e.target.checked)}
                    />
                    Show as a Curated Package
                  </label>
                  <button type="submit" disabled={savingService} className="btn btn-glow btn-sm">
                    <Check size={16} />
                    {savingService ? 'Saving...' : 'Save Service'}
                  </button>
                </div>
              </form>
            )}

            {editingServiceId !== null && editServiceDraft && (
              <form onSubmit={handleSaveEditedService} className="stitched-card tint-butter" style={{ display: 'grid', gap: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                  <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Edit: {editServiceDraft.name}</h2>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      setEditingServiceId(null);
                      setEditServiceDraft(null);
                    }}
                  >
                    <X size={16} />
                    Close
                  </button>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '14px' }}>
                  {editServiceDraft.currentImageUrl && (
                    <img
                      src={editServiceDraft.currentImageUrl}
                      alt={editServiceDraft.name}
                      style={{
                        width: '96px',
                        height: '72px',
                        objectFit: 'cover',
                        borderRadius: '14px',
                        border: '2px solid var(--border-soft)',
                      }}
                    />
                  )}
                  <div style={{ flex: '1 1 220px' }}>
                    <label className="field-label" htmlFor="edit-svc-file">
                      Change Picture (upload new photo)
                    </label>
                    <input
                      id="edit-svc-file"
                      type="file"
                      accept="image/*"
                      className="field-input"
                      style={{ padding: '8px 12px' }}
                      onChange={(e) =>
                        setEditServiceDraft({
                          ...editServiceDraft,
                          newFile: e.target.files?.[0] || null,
                        })
                      }
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px' }}>
                  <div>
                    <label className="field-label" htmlFor="edit-svc-name">Service / Plan Name *</label>
                    <input
                      id="edit-svc-name"
                      required
                      className="field-input"
                      value={editServiceDraft.name}
                      onChange={(e) => setEditServiceDraft({ ...editServiceDraft, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="edit-svc-price">Price *</label>
                    <input
                      id="edit-svc-price"
                      required
                      className="field-input"
                      value={editServiceDraft.priceLabel}
                      onChange={(e) => setEditServiceDraft({ ...editServiceDraft, priceLabel: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="edit-svc-color">Card Color</label>
                    <select
                      id="edit-svc-color"
                      className="field-select"
                      value={editServiceDraft.accentColor}
                      onChange={(e) => setEditServiceDraft({ ...editServiceDraft, accentColor: e.target.value })}
                    >
                      <option value="blush">Blush Pink</option>
                      <option value="lavender">Lavender</option>
                      <option value="peach">Peach</option>
                      <option value="butter">Butter Yellow</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="field-label" htmlFor="edit-svc-desc">Description</label>
                  <textarea
                    id="edit-svc-desc"
                    className="field-textarea"
                    value={editServiceDraft.shortDesc}
                    onChange={(e) => setEditServiceDraft({ ...editServiceDraft, shortDesc: e.target.value })}
                  />
                </div>

                <div>
                  <label className="field-label" htmlFor="edit-svc-inc">Bullet Points (one per line)</label>
                  <textarea
                    id="edit-svc-inc"
                    className="field-textarea"
                    style={{ minHeight: '68px' }}
                    value={editServiceDraft.inclusionsText}
                    onChange={(e) => setEditServiceDraft({ ...editServiceDraft, inclusionsText: e.target.value })}
                  />
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
                    <input
                      type="checkbox"
                      checked={editServiceDraft.isPackage}
                      onChange={(e) => setEditServiceDraft({ ...editServiceDraft, isPackage: e.target.checked })}
                    />
                    Curated Package
                  </label>
                  <button type="submit" disabled={savingService} className="btn btn-glow btn-sm">
                    <Check size={16} />
                    {savingService ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '18px' }}>
              {services.map((svc) => (
                <div
                  key={svc.id}
                  className={`stitched-card stitched-card--compact tint-${svc.accentColor || 'blush'}`}
                  style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
                >
                  <div>
                    {svc.imageUrl && (
                      <div
                        style={{
                          borderRadius: '14px',
                          overflow: 'hidden',
                          aspectRatio: '16 / 10',
                          marginBottom: '10px',
                          background: 'var(--surface)',
                        }}
                      >
                        <img
                          src={svc.imageUrl}
                          alt={svc.name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginBottom: '6px' }}>
                      <span className="pill-badge">{svc.priceLabel}</span>
                      <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--muted)' }}>
                        {svc.isPackage ? 'Package' : 'Service'}
                      </span>
                    </div>
                    <h3 style={{ fontSize: '1.15rem', marginBottom: '4px' }}>{svc.name}</h3>
                    <p style={{ fontSize: '0.9rem', color: 'var(--muted)', margin: '0 0 12px' }}>
                      {svc.shortDesc}
                    </p>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      style={{ flex: 1 }}
                      onClick={() => startEditingService(svc)}
                    >
                      <Pencil size={14} />
                      Edit Pic &amp; Price
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-label={`Delete ${svc.name}`}
                      onClick={() => handleDeleteService(svc)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: ACCOUNT, REVIEWS & SITE INFO */}
        {activeTab === 'account' && (
          <div style={{ display: 'grid', gap: '22px' }}>
            <form onSubmit={handleSaveSettings} className="stitched-card" style={{ display: 'grid', gap: '14px' }}>
              <h2 style={{ fontSize: '1.3rem', margin: 0 }}>Profile, Account &amp; Business Details</h2>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: '14px',
                  padding: '12px 14px',
                  borderRadius: '16px',
                  background: 'var(--surface-soft)',
                  border: '1.5px dashed var(--stitch-color)',
                }}
              >
                <div
                  style={{
                    width: '60px',
                    height: '60px',
                    borderRadius: '50%',
                    overflow: 'hidden',
                    background: 'linear-gradient(135deg, var(--blush), var(--butter))',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.4rem',
                    fontWeight: 800,
                    color: '#5b3a34',
                    flexShrink: 0,
                  }}
                >
                  {settings.ownerAvatarUrl ? (
                    <img
                      src={settings.ownerAvatarUrl}
                      alt={settings.ownerName || 'Carl'}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    (settings.ownerName || 'Carl').slice(0, 1).toUpperCase()
                  )}
                </div>
                <div style={{ flex: '1 1 220px' }}>
                  <label className="field-label" htmlFor="set-avatar">
                    Profile Picture {uploadingAvatar ? '(Uploading...)' : ''}
                  </label>
                  <input
                    id="set-avatar"
                    type="file"
                    accept="image/*"
                    className="field-input"
                    style={{ padding: '7px 12px' }}
                    onChange={(e) => handleAvatarUpload(e.target.files?.[0] || null)}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
                <div>
                  <label className="field-label" htmlFor="set-owner-name">Your Name</label>
                  <input
                    id="set-owner-name"
                    className="field-input"
                    value={settingsDraft.ownerName || 'Carl'}
                    onChange={(e) => setSettingsDraft((prev) => ({ ...prev, ownerName: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="set-pin">Change Login PIN (optional)</label>
                  <input
                    id="set-pin"
                    type="password"
                    inputMode="numeric"
                    className="field-input"
                    placeholder="New 4+ digit PIN"
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="set-phone">Phone Number</label>
                  <input
                    id="set-phone"
                    className="field-input"
                    value={settingsDraft.phone}
                    onChange={(e) => setSettingsDraft((prev) => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="set-msg">Messenger Link</label>
                  <input
                    id="set-msg"
                    className="field-input"
                    value={settingsDraft.messengerUrl}
                    onChange={(e) => setSettingsDraft((prev) => ({ ...prev, messengerUrl: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <label className="field-label" htmlFor="set-headline">Home Page Headline</label>
                <input
                  id="set-headline"
                  className="field-input"
                  value={settingsDraft.heroHeadline}
                  onChange={(e) => setSettingsDraft((prev) => ({ ...prev, heroHeadline: e.target.value }))}
                />
              </div>

              <div>
                <button type="submit" className="btn btn-glow btn-sm">
                  <Check size={16} />
                  Save Settings
                </button>
              </div>
            </form>

            <div className="stitched-card tint-butter" style={{ display: 'grid', gap: '14px' }}>
              <h2 style={{ fontSize: '1.3rem', margin: 0 }}>Customer Reviews</h2>

              <form onSubmit={handleAddTestimonial} style={{ display: 'grid', gap: '10px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
                  <input
                    required
                    className="field-input"
                    placeholder="Customer name (e.g., Sarah K.)"
                    value={testAuthor}
                    onChange={(e) => setTestAuthor(e.target.value)}
                  />
                  <input
                    className="field-input"
                    placeholder="Event (e.g., 1st Birthday)"
                    value={testEvent}
                    onChange={(e) => setTestEvent(e.target.value)}
                  />
                </div>
                <textarea
                  required
                  className="field-textarea"
                  style={{ minHeight: '64px' }}
                  placeholder="Write what they said..."
                  value={testQuote}
                  onChange={(e) => setTestQuote(e.target.value)}
                />
                <div>
                  <button type="submit" className="btn btn-soft btn-sm">
                    <Plus size={15} />
                    Add Review
                  </button>
                </div>
              </form>

              {editingTestId !== null && editTestDraft && (
                <form
                  onSubmit={handleSaveEditedTestimonial}
                  style={{
                    background: 'var(--surface)',
                    padding: '14px',
                    borderRadius: '16px',
                    border: '2px solid var(--blush)',
                    display: 'grid',
                    gap: '10px',
                  }}
                >
                  <strong>Edit Review</strong>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px' }}>
                    <input
                      required
                      className="field-input"
                      value={editTestDraft.author}
                      onChange={(e) => setEditTestDraft({ ...editTestDraft, author: e.target.value })}
                    />
                    <input
                      className="field-input"
                      value={editTestDraft.eventType}
                      onChange={(e) => setEditTestDraft({ ...editTestDraft, eventType: e.target.value })}
                    />
                  </div>
                  <textarea
                    required
                    className="field-textarea"
                    value={editTestDraft.quote}
                    onChange={(e) => setEditTestDraft({ ...editTestDraft, quote: e.target.value })}
                  />
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button type="submit" className="btn btn-glow btn-sm">Save</button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setEditingTestId(null);
                        setEditTestDraft(null);
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div style={{ display: 'grid', gap: '10px' }}>
                {testimonials.map((t) => (
                  <div
                    key={t.id}
                    style={{
                      background: 'var(--surface)',
                      padding: '12px 14px',
                      borderRadius: '14px',
                      border: '1.5px dashed var(--stitch-color)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                        <strong>{t.author}</strong>
                        <span style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>&bull; {t.eventType}</span>
                        <Star size={14} fill="#fde7a6" stroke="#e4a942" />
                      </div>
                      <p style={{ margin: 0, fontSize: '0.92rem' }}>&ldquo;{t.quote}&rdquo;</p>
                    </div>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'flex-start' }}>
                      <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        aria-label={`Edit review from ${t.author}`}
                        onClick={() => {
                          setEditingTestId(t.id);
                          setEditTestDraft({
                            author: t.author,
                            eventType: t.eventType,
                            quote: t.quote,
                          });
                        }}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        aria-label={`Delete review from ${t.author}`}
                        onClick={() => handleDeleteTestimonial(t)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
