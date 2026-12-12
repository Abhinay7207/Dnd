import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import express from 'express';
import multer from 'multer';
import { createStore } from './store.js';
import { createStorage } from './storage.js';
import { generateSessionToken, hashPin, requireOwner, verifyPin } from './auth.js';

const VALID_BOOKING_STATUSES = new Set(['new', 'contacted', 'confirmed', 'completed', 'archived']);
const VALID_GALLERY_CATEGORIES = new Set([
  'Birthdays',
  'Weddings & Engagements',
  'Christenings',
  "Kids' Parties",
  'Christmas & Special Events',
]);

function parseJsonSafe(raw, fallback) {
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function slugify(value) {
  return (
    String(value || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `service-${Date.now()}`
  );
}

function normalizeInclusions(raw) {
  if (Array.isArray(raw)) {
    return raw.map((i) => String(i).trim()).filter(Boolean);
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      const parsed = parseJsonSafe(trimmed, []);
      return Array.isArray(parsed) ? parsed.map((i) => String(i).trim()).filter(Boolean) : [];
    }
    return trimmed
      .split('\n')
      .map((i) => i.trim())
      .filter(Boolean);
  }
  return [];
}

function asyncRoute(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

export function createApp({
  dbPath,
  postgresUrl,
  uploadsDir,
  blobToken,
  clientDistDir,
} = {}) {
  const store = createStore({ dbPath, postgresUrl });
  const storage = createStorage({ uploadsDir, blobToken });

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 8 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      if (file.mimetype && file.mimetype.startsWith('image/')) {
        cb(null, true);
      } else {
        cb(new Error('Only image files are allowed.'));
      }
    },
  });

  const uploadEventPhotos = upload.fields([
    { name: 'image', maxCount: 1 },
    { name: 'images', maxCount: 10 },
  ]);

  const app = express();
  app.use(express.json({ limit: '2mb' }));
  if (uploadsDir && !storage.useBlob) {
    app.use('/uploads', express.static(uploadsDir));
  }

  const publicStreams = new Set();
  const ownerStreams = new Set();

  function sendSse(res, event, data) {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  }

  function broadcastSiteUpdate(reason) {
    for (const res of publicStreams) {
      sendSse(res, 'site_updated', { reason, at: Date.now() });
    }
    for (const res of ownerStreams) {
      sendSse(res, 'site_updated', { reason, at: Date.now() });
    }
  }

  function broadcastBookingEvent(event, booking) {
    for (const res of ownerStreams) {
      sendSse(res, event, { booking, at: Date.now() });
    }
  }

  app.get('/api/public/stream', (req, res) => {
    if (process.env.VERCEL === '1') {
      return res.status(204).end();
    }
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    sendSse(res, 'connected', { ok: true });
    publicStreams.add(res);
    const keepAlive = setInterval(() => {
      res.write(': keepalive\n\n');
    }, 25000);
    req.on('close', () => {
      clearInterval(keepAlive);
      publicStreams.delete(res);
    });
  });

  app.get(
    '/api/owner/stream',
    asyncRoute(async (req, res) => {
      if (process.env.VERCEL === '1') {
        return res.status(204).end();
      }
      const token = String(req.query.token || '').trim();
      const valid = token && (await store.hasValidSession(token));
      if (!valid) {
        return res.status(401).json({ error: 'Owner sign-in required.' });
      }
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();
      sendSse(res, 'connected', { ok: true });
      ownerStreams.add(res);
      const keepAlive = setInterval(() => {
        res.write(': keepalive\n\n');
      }, 25000);
      req.on('close', () => {
        clearInterval(keepAlive);
        ownerStreams.delete(res);
      });
    })
  );

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: "Carl's D&D API",
      db: store.mode,
      storage: storage.useBlob ? 'vercel-blob' : 'local',
    });
  });

  // Public site payload
  app.get(
    '/api/public/site',
    asyncRoute(async (_req, res) => {
      const [settings, gallery, services, testimonials] = await Promise.all([
        store.getSiteSettings(),
        store.listGallery(),
        store.listServices(),
        store.listTestimonials(),
      ]);
      res.json({ settings, gallery, services, testimonials });
    })
  );

  // Public booking submission
  app.post(
    '/api/public/bookings',
    asyncRoute(async (req, res) => {
      const {
        customerName,
        phone,
        email = '',
        messengerName = '',
        eventType,
        eventDate,
        venueArea = '',
        guestCount = '',
        selectedServices = [],
        colorPalette = '',
        notes = '',
      } = req.body || {};

      if (!customerName || !String(customerName).trim()) {
        return res.status(400).json({ error: 'Please share your name so we know who to reply to.' });
      }
      if (!phone || !String(phone).trim()) {
        return res.status(400).json({ error: 'Please enter a phone number or Messenger contact.' });
      }
      if (!eventType || !String(eventType).trim()) {
        return res.status(400).json({ error: 'Please choose an event type.' });
      }
      if (!eventDate || !String(eventDate).trim()) {
        return res.status(400).json({ error: 'Please pick an event date.' });
      }

      const servicesList = Array.isArray(selectedServices)
        ? selectedServices.map((s) => String(s).trim()).filter(Boolean)
        : [];

      const now = new Date().toISOString();
      const created = await store.createBooking({
        customerName: String(customerName).trim(),
        phone: String(phone).trim(),
        email: String(email).trim(),
        messengerName: String(messengerName).trim(),
        eventType: String(eventType).trim(),
        eventDate: String(eventDate).trim(),
        venueArea: String(venueArea).trim(),
        guestCount: String(guestCount).trim(),
        selectedServices: servicesList,
        colorPalette: String(colorPalette).trim(),
        notes: String(notes).trim(),
        createdAt: now,
        updatedAt: now,
      });

      broadcastBookingEvent('booking_created', created);
      return res.status(201).json({ booking: created });
    })
  );

  // Owner Auth
  app.post(
    '/api/owner/login',
    asyncRoute(async (req, res) => {
      const { pin } = req.body || {};
      if (!pin || !String(pin).trim()) {
        return res.status(400).json({ error: 'Please enter your owner PIN.' });
      }
      const storedHash = await store.getOwnerPinHash();
      if (!storedHash || !verifyPin(String(pin).trim(), storedHash)) {
        return res.status(401).json({ error: 'That PIN did not match. Please try again.' });
      }

      const token = generateSessionToken();
      const now = new Date();
      const expires = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      await store.createSession(token, now.toISOString(), expires.toISOString());

      return res.json({ token, expiresAt: expires.toISOString() });
    })
  );

  const ownerGuard = requireOwner(store);

  app.post(
    '/api/owner/logout',
    ownerGuard,
    asyncRoute(async (req, res) => {
      await store.deleteSession(req.ownerToken);
      res.json({ ok: true });
    })
  );

  app.get('/api/owner/session', ownerGuard, (_req, res) => {
    res.json({ authenticated: true });
  });

  // Bookings management
  app.get(
    '/api/owner/bookings',
    ownerGuard,
    asyncRoute(async (req, res) => {
      const status = String(req.query.status || '').trim().toLowerCase();
      const q = String(req.query.q || '').trim().toLowerCase();

      let rows = await store.listBookings();
      if (status && status !== 'all') {
        rows = rows.filter((r) => r.status === status);
      }
      if (q) {
        rows = rows.filter((r) => {
          const haystack = [
            r.referenceCode,
            r.customerName,
            r.phone,
            r.email,
            r.messengerName,
            r.eventType,
            r.eventDate,
            r.venueArea,
            r.notes,
          ]
            .join(' ')
            .toLowerCase();
          return haystack.includes(q);
        });
      }

      res.json({ bookings: rows });
    })
  );

  app.patch(
    '/api/owner/bookings/:id',
    ownerGuard,
    asyncRoute(async (req, res) => {
      const id = Number(req.params.id);
      const existing = await store.getBookingById(id);
      if (!existing) {
        return res.status(404).json({ error: 'Booking not found.' });
      }

      const nextStatus =
        req.body?.status !== undefined ? String(req.body.status).toLowerCase() : existing.status;
      if (!VALID_BOOKING_STATUSES.has(nextStatus)) {
        return res.status(400).json({ error: 'Invalid booking status.' });
      }

      const nextOwnerNotes =
        req.body?.ownerNotes !== undefined ? String(req.body.ownerNotes) : existing.ownerNotes;

      const updated = await store.updateBooking(id, {
        status: nextStatus,
        ownerNotes: nextOwnerNotes,
        updatedAt: new Date().toISOString(),
      });
      broadcastBookingEvent('booking_updated', updated);
      res.json({ booking: updated });
    })
  );

  app.delete(
    '/api/owner/bookings/:id',
    ownerGuard,
    asyncRoute(async (req, res) => {
      const id = Number(req.params.id);
      const removed = await store.deleteBooking(id);
      if (!removed) {
        return res.status(404).json({ error: 'Booking not found.' });
      }
      broadcastBookingEvent('booking_deleted', { id });
      res.json({ ok: true });
    })
  );

  async function saveUploadedEventPhotos(req) {
    const files = [];
    if (req.file) files.push(req.file);
    if (req.files?.image) files.push(...req.files.image);
    if (req.files?.images) files.push(...req.files.images);
    const urls = [];
    for (const f of files) {
      const url = await storage.saveImageFile(f);
      if (url) urls.push(url);
    }
    return urls;
  }

  // Gallery & Events management
  app.post(
    '/api/owner/gallery',
    ownerGuard,
    uploadEventPhotos,
    asyncRoute(async (req, res) => {
      const {
        title,
        caption = '',
        details = '',
        themeColors = '',
        eventLocation = '',
        category = 'Birthdays',
        imageUrl = '',
        imageUrls = '',
        altText = '',
        featured = false,
        sortOrder = 0,
      } = req.body || {};

      const uploadedUrls = await saveUploadedEventPhotos(req);
      const pastedList = [
        ...String(imageUrl || '')
          .split(/[\n,]+/)
          .map((s) => s.trim())
          .filter(Boolean),
        ...(Array.isArray(imageUrls)
          ? imageUrls.map((s) => String(s).trim()).filter(Boolean)
          : parseJsonSafe(String(imageUrls || '[]'), [])),
      ];

      const allImages = [...uploadedUrls, ...pastedList].filter(
        (u, idx, arr) => u && arr.indexOf(u) === idx
      );

      if (!title || !String(title).trim()) {
        return res.status(400).json({ error: 'Please add a short title for this event.' });
      }
      if (allImages.length === 0) {
        return res
          .status(400)
          .json({ error: 'Please upload at least one photo or paste an image link.' });
      }

      const cleanCategory = VALID_GALLERY_CATEGORIES.has(category) ? category : 'Birthdays';
      const isFeatured =
        featured === true || featured === 'true' || featured === 1 || featured === '1';

      const created = await store.createGalleryItem({
        title: String(title).trim(),
        caption: String(caption).trim(),
        details: String(details).trim(),
        themeColors: String(themeColors).trim(),
        eventLocation: String(eventLocation).trim(),
        category: cleanCategory,
        imageUrl: allImages[0],
        extraImages: allImages.slice(1),
        altText: String(altText || title).trim(),
        featured: isFeatured,
        sortOrder: Number(sortOrder) || 0,
        createdAt: new Date().toISOString(),
      });

      broadcastSiteUpdate('gallery_created');
      res.status(201).json({ item: created });
    })
  );

  app.put(
    '/api/owner/gallery/:id',
    ownerGuard,
    uploadEventPhotos,
    asyncRoute(async (req, res) => {
      const id = Number(req.params.id);
      const existing = await store.getGalleryById(id);
      if (!existing) {
        return res.status(404).json({ error: 'Event not found.' });
      }

      const body = req.body || {};
      const title = body.title !== undefined ? String(body.title).trim() : existing.title;
      const caption = body.caption !== undefined ? String(body.caption).trim() : existing.caption;
      const details = body.details !== undefined ? String(body.details).trim() : existing.details;
      const themeColors =
        body.themeColors !== undefined ? String(body.themeColors).trim() : existing.themeColors;
      const eventLocation =
        body.eventLocation !== undefined
          ? String(body.eventLocation).trim()
          : existing.eventLocation;
      const category =
        body.category !== undefined && VALID_GALLERY_CATEGORIES.has(body.category)
          ? body.category
          : existing.category;

      const previousAll = existing.images || [existing.imageUrl];
      const uploadedUrls = await saveUploadedEventPhotos(req);
      const pastedUrls = String(body.imageUrl || '')
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);

      let retainedImages = previousAll;
      if (body.existingImages !== undefined) {
        const parsed = Array.isArray(body.existingImages)
          ? body.existingImages
          : parseJsonSafe(String(body.existingImages), previousAll);
        if (Array.isArray(parsed)) {
          retainedImages = parsed.map((u) => String(u).trim()).filter(Boolean);
        }
      }

      const nextAllImages = [...retainedImages, ...uploadedUrls, ...pastedUrls].filter(
        (u, idx, arr) => u && arr.indexOf(u) === idx
      );

      if (nextAllImages.length === 0) {
        return res.status(400).json({ error: 'An event needs at least one photo.' });
      }

      const altText = body.altText !== undefined ? String(body.altText).trim() : existing.altText;
      const featured =
        body.featured !== undefined
          ? body.featured === true ||
            body.featured === 'true' ||
            body.featured === 1 ||
            body.featured === '1'
          : existing.featured;
      const sortOrder =
        body.sortOrder !== undefined ? Number(body.sortOrder) || 0 : existing.sortOrder;

      const updated = await store.updateGalleryItem(id, {
        title,
        caption,
        details,
        themeColors,
        eventLocation,
        category,
        imageUrl: nextAllImages[0],
        extraImages: nextAllImages.slice(1),
        altText,
        featured,
        sortOrder,
      });

      for (const oldUrl of previousAll) {
        if (!nextAllImages.includes(oldUrl)) {
          await storage.deleteImageFile(oldUrl);
        }
      }

      broadcastSiteUpdate('gallery_updated');
      res.json({ item: updated });
    })
  );

  app.delete(
    '/api/owner/gallery/:id',
    ownerGuard,
    asyncRoute(async (req, res) => {
      const id = Number(req.params.id);
      const existing = await store.getGalleryById(id);
      if (!existing) {
        return res.status(404).json({ error: 'Event not found.' });
      }
      await store.deleteGalleryItem(id);

      for (const url of existing.images || [existing.imageUrl]) {
        await storage.deleteImageFile(url);
      }

      broadcastSiteUpdate('gallery_deleted');
      res.json({ ok: true });
    })
  );

  // Services management
  app.post(
    '/api/owner/services',
    ownerGuard,
    upload.single('image'),
    asyncRoute(async (req, res) => {
      const {
        name,
        shortDesc = '',
        priceLabel = 'Custom quote',
        inclusions = [],
        imageUrl = '',
        iconName = 'sparkles',
        accentColor = 'blush',
        isPackage = false,
        sortOrder = 10,
      } = req.body || {};

      if (!name || !String(name).trim()) {
        return res.status(400).json({ error: 'Service name is required.' });
      }

      const baseSlug = slugify(name);
      const slug = `${baseSlug}-${crypto.randomBytes(2).toString('hex')}`;
      const cleanInclusions = normalizeInclusions(inclusions);
      const uploadedUrl = req.file ? await storage.saveImageFile(req.file) : '';
      const finalImageUrl = uploadedUrl || String(imageUrl || '').trim();
      const isPkgFlag =
        isPackage === true || isPackage === 'true' || isPackage === 1 || isPackage === '1';

      const created = await store.createService({
        name: String(name).trim(),
        slug,
        shortDesc: String(shortDesc).trim(),
        priceLabel: String(priceLabel).trim(),
        inclusions: cleanInclusions,
        imageUrl: finalImageUrl,
        iconName: String(iconName),
        accentColor: String(accentColor),
        isPackage: isPkgFlag,
        sortOrder: Number(sortOrder) || 0,
      });

      broadcastSiteUpdate('service_created');
      res.status(201).json({ service: created });
    })
  );

  app.put(
    '/api/owner/services/:id',
    ownerGuard,
    upload.single('image'),
    asyncRoute(async (req, res) => {
      const id = Number(req.params.id);
      const existing = await store.getServiceById(id);
      if (!existing) {
        return res.status(404).json({ error: 'Service not found.' });
      }

      const body = req.body || {};
      const name = body.name !== undefined ? String(body.name).trim() : existing.name;
      const shortDesc =
        body.shortDesc !== undefined ? String(body.shortDesc).trim() : existing.shortDesc;
      const priceLabel =
        body.priceLabel !== undefined ? String(body.priceLabel).trim() : existing.priceLabel;
      const inclusions =
        body.inclusions !== undefined
          ? normalizeInclusions(body.inclusions)
          : existing.inclusions;
      const uploadedUrl = req.file ? await storage.saveImageFile(req.file) : '';
      const nextImageUrl = uploadedUrl
        ? uploadedUrl
        : body.imageUrl !== undefined
          ? String(body.imageUrl).trim()
          : existing.imageUrl || '';
      const iconName = body.iconName !== undefined ? String(body.iconName) : existing.iconName;
      const accentColor =
        body.accentColor !== undefined ? String(body.accentColor) : existing.accentColor;
      const isPackage =
        body.isPackage !== undefined
          ? body.isPackage === true ||
            body.isPackage === 'true' ||
            body.isPackage === 1 ||
            body.isPackage === '1'
          : existing.isPackage;
      const sortOrder =
        body.sortOrder !== undefined ? Number(body.sortOrder) || 0 : existing.sortOrder;

      const updated = await store.updateService(id, {
        name,
        shortDesc,
        priceLabel,
        inclusions,
        imageUrl: nextImageUrl,
        iconName,
        accentColor,
        isPackage,
        sortOrder,
      });

      if (existing.imageUrl && existing.imageUrl !== nextImageUrl) {
        await storage.deleteImageFile(existing.imageUrl);
      }

      broadcastSiteUpdate('service_updated');
      res.json({ service: updated });
    })
  );

  app.delete(
    '/api/owner/services/:id',
    ownerGuard,
    asyncRoute(async (req, res) => {
      const id = Number(req.params.id);
      const existing = await store.getServiceById(id);
      if (!existing) {
        return res.status(404).json({ error: 'Service not found.' });
      }
      await store.deleteService(id);
      if (existing.imageUrl) {
        await storage.deleteImageFile(existing.imageUrl);
      }
      broadcastSiteUpdate('service_deleted');
      res.json({ ok: true });
    })
  );

  // Testimonials management
  app.post(
    '/api/owner/testimonials',
    ownerGuard,
    asyncRoute(async (req, res) => {
      const { author, eventType = 'Celebration', quote, rating = 5, featured = true } =
        req.body || {};
      if (!author || !String(author).trim() || !quote || !String(quote).trim()) {
        return res.status(400).json({ error: 'Author and quote are required.' });
      }
      const created = await store.createTestimonial({
        author: String(author).trim(),
        eventType: String(eventType).trim(),
        quote: String(quote).trim(),
        rating: Math.min(5, Math.max(1, Number(rating) || 5)),
        featured: Boolean(featured),
        createdAt: new Date().toISOString(),
      });
      broadcastSiteUpdate('testimonial_created');
      res.status(201).json({ testimonial: created });
    })
  );

  app.put(
    '/api/owner/testimonials/:id',
    ownerGuard,
    asyncRoute(async (req, res) => {
      const id = Number(req.params.id);
      const existing = await store.getTestimonialById(id);
      if (!existing) {
        return res.status(404).json({ error: 'Testimonial not found.' });
      }
      const body = req.body || {};
      const updated = await store.updateTestimonial(id, {
        author: body.author !== undefined ? String(body.author).trim() : existing.author,
        eventType:
          body.eventType !== undefined ? String(body.eventType).trim() : existing.eventType,
        quote: body.quote !== undefined ? String(body.quote).trim() : existing.quote,
        rating:
          body.rating !== undefined
            ? Math.min(5, Math.max(1, Number(body.rating) || 5))
            : existing.rating,
        featured: body.featured !== undefined ? Boolean(body.featured) : existing.featured,
      });

      broadcastSiteUpdate('testimonial_updated');
      res.json({ testimonial: updated });
    })
  );

  app.delete(
    '/api/owner/testimonials/:id',
    ownerGuard,
    asyncRoute(async (req, res) => {
      const id = Number(req.params.id);
      const removed = await store.deleteTestimonial(id);
      if (!removed) {
        return res.status(404).json({ error: 'Testimonial not found.' });
      }
      broadcastSiteUpdate('testimonial_deleted');
      res.json({ ok: true });
    })
  );

  // Site settings, PIN, and owner avatar
  app.put(
    '/api/owner/settings',
    ownerGuard,
    asyncRoute(async (req, res) => {
      const current = await store.getSiteSettings();
      const { newPin, ...incoming } = req.body || {};

      const updatedSettings = {
        ...current,
        ...incoming,
      };
      await store.saveSiteSettings(updatedSettings);

      if (newPin && String(newPin).trim().length >= 4) {
        await store.setOwnerPinHash(hashPin(String(newPin).trim()));
      }

      broadcastSiteUpdate('settings_updated');
      res.json({ settings: updatedSettings });
    })
  );

  app.post(
    '/api/owner/avatar',
    ownerGuard,
    upload.single('avatar'),
    asyncRoute(async (req, res) => {
      if (!req.file) {
        return res.status(400).json({ error: 'Please pick an image for your profile photo.' });
      }
      const current = await store.getSiteSettings();
      const nextUrl = await storage.saveImageFile(req.file);
      if (current.ownerAvatarUrl && current.ownerAvatarUrl !== nextUrl) {
        await storage.deleteImageFile(current.ownerAvatarUrl);
      }
      const updatedSettings = {
        ...current,
        ownerAvatarUrl: nextUrl,
      };
      await store.saveSiteSettings(updatedSettings);
      broadcastSiteUpdate('avatar_updated');
      res.json({ settings: updatedSettings });
    })
  );

  // Error handling
  app.use((err, _req, res, _next) => {
    if (err instanceof multer.MulterError || err?.message) {
      return res.status(400).json({ error: err.message || 'Upload failed.' });
    }
    return res.status(500).json({ error: 'Something went wrong.' });
  });

  // Serve built client when running as standalone Node server
  if (clientDistDir && fs.existsSync(clientDistDir)) {
    app.use(express.static(clientDistDir));
    app.get('/{*splat}', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
        return next();
      }
      return res.sendFile(path.join(clientDistDir, 'index.html'));
    });
  }

  app.locals.store = store;
  app.locals.closeStreams = () => {
    for (const res of publicStreams) res.end();
    for (const res of ownerStreams) res.end();
    publicStreams.clear();
    ownerStreams.clear();
  };
  return app;
}
