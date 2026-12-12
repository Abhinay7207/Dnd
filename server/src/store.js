import crypto from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import { initDatabase } from './db.js';
import { hashPin } from './auth.js';
import {
  DEFAULT_GALLERY,
  DEFAULT_SERVICES,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_TESTIMONIALS,
} from './seed.js';

function parseJsonSafe(raw, fallback) {
  try {
    return typeof raw === 'string' ? JSON.parse(raw) : raw ?? fallback;
  } catch {
    return fallback;
  }
}

function serializeBooking(row) {
  return {
    id: Number(row.id),
    referenceCode: row.reference_code,
    customerName: row.customer_name,
    phone: row.phone,
    email: row.email || '',
    messengerName: row.messenger_name || '',
    eventType: row.event_type,
    eventDate: row.event_date,
    venueArea: row.venue_area || '',
    guestCount: row.guest_count || '',
    selectedServices: parseJsonSafe(row.selected_services, []),
    colorPalette: row.color_palette || '',
    notes: row.notes || '',
    status: row.status,
    ownerNotes: row.owner_notes || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function serializeGalleryItem(row) {
  const extras = parseJsonSafe(row.extra_images || '[]', []);
  const allImages = [row.image_url, ...(Array.isArray(extras) ? extras : [])]
    .map((u) => String(u || '').trim())
    .filter(Boolean)
    .filter((u, idx, arr) => arr.indexOf(u) === idx);

  return {
    id: Number(row.id),
    title: row.title,
    caption: row.caption || '',
    details: row.details || '',
    themeColors: row.theme_colors || '',
    eventLocation: row.event_location || '',
    category: row.category,
    imageUrl: allImages[0] || row.image_url,
    images: allImages,
    altText: row.alt_text || row.title,
    featured: Boolean(row.featured),
    sortOrder: Number(row.sort_order) || 0,
    createdAt: row.created_at,
  };
}

function serializeService(row) {
  return {
    id: Number(row.id),
    name: row.name,
    slug: row.slug,
    shortDesc: row.short_desc || '',
    priceLabel: row.price_label || '',
    inclusions: parseJsonSafe(row.inclusions, []),
    imageUrl: row.image_url || '',
    iconName: row.icon_name || 'sparkles',
    accentColor: row.accent_color || 'blush',
    isPackage: Boolean(row.is_package),
    sortOrder: Number(row.sort_order) || 0,
  };
}

function serializeTestimonial(row) {
  return {
    id: Number(row.id),
    author: row.author,
    eventType: row.event_type || '',
    quote: row.quote,
    rating: Number(row.rating) || 5,
    featured: Boolean(row.featured),
    createdAt: row.created_at,
  };
}

function createSqliteStore(dbPath) {
  const db = initDatabase(dbPath);

  async function generateReferenceCode() {
    for (let i = 0; i < 8; i += 1) {
      const code = `CD-${crypto.randomInt(1000, 9999)}`;
      const existing = db.prepare('SELECT 1 FROM bookings WHERE reference_code = ?').get(code);
      if (!existing) return code;
    }
    return `CD-${Date.now().toString().slice(-6)}`;
  }

  return {
    mode: 'sqlite',
    close: () => db.close(),

    async getSiteSettings() {
      const row = db.prepare('SELECT value FROM settings WHERE key = ?').get('site_settings');
      return row ? parseJsonSafe(row.value, {}) : {};
    },

    async saveSiteSettings(nextSettings) {
      db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(
        'site_settings',
        JSON.stringify(nextSettings)
      );
      return nextSettings;
    },

    async getOwnerPinHash() {
      const row = db.prepare('SELECT value FROM settings WHERE key = ?').get('owner_pin_hash');
      return row?.value || '';
    },

    async setOwnerPinHash(pinHash) {
      db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(
        'owner_pin_hash',
        pinHash
      );
    },

    async createSession(token, createdAt, expiresAt) {
      db.prepare('INSERT INTO owner_sessions (token, created_at, expires_at) VALUES (?, ?, ?)').run(
        token,
        createdAt,
        expiresAt
      );
    },

    async hasValidSession(token) {
      const now = new Date().toISOString();
      const row = db
        .prepare('SELECT 1 FROM owner_sessions WHERE token = ? AND expires_at > ?')
        .get(token, now);
      return Boolean(row);
    },

    async deleteSession(token) {
      db.prepare('DELETE FROM owner_sessions WHERE token = ?').run(token);
    },

    async listGallery() {
      return db
        .prepare('SELECT * FROM gallery_items ORDER BY sort_order ASC, id DESC')
        .all()
        .map(serializeGalleryItem);
    },

    async getGalleryById(id) {
      const row = db.prepare('SELECT * FROM gallery_items WHERE id = ?').get(id);
      return row ? serializeGalleryItem(row) : null;
    },

    async createGalleryItem(data) {
      const result = db
        .prepare(
          `INSERT INTO gallery_items (
            title, caption, details, theme_colors, event_location,
            category, image_url, extra_images, alt_text, featured, sort_order, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          data.title,
          data.caption,
          data.details,
          data.themeColors,
          data.eventLocation,
          data.category,
          data.imageUrl,
          JSON.stringify(data.extraImages),
          data.altText,
          data.featured ? 1 : 0,
          data.sortOrder,
          data.createdAt
        );
      return this.getGalleryById(result.lastInsertRowid);
    },

    async updateGalleryItem(id, data) {
      db.prepare(
        `UPDATE gallery_items
         SET title = ?, caption = ?, details = ?, theme_colors = ?, event_location = ?,
             category = ?, image_url = ?, extra_images = ?, alt_text = ?, featured = ?, sort_order = ?
         WHERE id = ?`
      ).run(
        data.title,
        data.caption,
        data.details,
        data.themeColors,
        data.eventLocation,
        data.category,
        data.imageUrl,
        JSON.stringify(data.extraImages),
        data.altText,
        data.featured ? 1 : 0,
        data.sortOrder,
        id
      );
      return this.getGalleryById(id);
    },

    async deleteGalleryItem(id) {
      const info = db.prepare('DELETE FROM gallery_items WHERE id = ?').run(id);
      return info.changes > 0;
    },

    async listServices() {
      return db
        .prepare('SELECT * FROM services ORDER BY sort_order ASC, id ASC')
        .all()
        .map(serializeService);
    },

    async getServiceById(id) {
      const row = db.prepare('SELECT * FROM services WHERE id = ?').get(id);
      return row ? serializeService(row) : null;
    },

    async createService(data) {
      const result = db
        .prepare(
          `INSERT INTO services (name, slug, short_desc, price_label, inclusions, image_url, icon_name, accent_color, is_package, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          data.name,
          data.slug,
          data.shortDesc,
          data.priceLabel,
          JSON.stringify(data.inclusions),
          data.imageUrl,
          data.iconName,
          data.accentColor,
          data.isPackage ? 1 : 0,
          data.sortOrder
        );
      return this.getServiceById(result.lastInsertRowid);
    },

    async updateService(id, data) {
      db.prepare(
        `UPDATE services
         SET name = ?, short_desc = ?, price_label = ?, inclusions = ?, image_url = ?, icon_name = ?, accent_color = ?, is_package = ?, sort_order = ?
         WHERE id = ?`
      ).run(
        data.name,
        data.shortDesc,
        data.priceLabel,
        JSON.stringify(data.inclusions),
        data.imageUrl,
        data.iconName,
        data.accentColor,
        data.isPackage ? 1 : 0,
        data.sortOrder,
        id
      );
      return this.getServiceById(id);
    },

    async deleteService(id) {
      const info = db.prepare('DELETE FROM services WHERE id = ?').run(id);
      return info.changes > 0;
    },

    async listTestimonials() {
      return db
        .prepare('SELECT * FROM testimonials ORDER BY id DESC')
        .all()
        .map(serializeTestimonial);
    },

    async getTestimonialById(id) {
      const row = db.prepare('SELECT * FROM testimonials WHERE id = ?').get(id);
      return row ? serializeTestimonial(row) : null;
    },

    async createTestimonial(data) {
      const result = db
        .prepare(
          `INSERT INTO testimonials (author, event_type, quote, rating, featured, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .run(
          data.author,
          data.eventType,
          data.quote,
          data.rating,
          data.featured ? 1 : 0,
          data.createdAt
        );
      return this.getTestimonialById(result.lastInsertRowid);
    },

    async updateTestimonial(id, data) {
      db.prepare(
        `UPDATE testimonials SET author = ?, event_type = ?, quote = ?, rating = ?, featured = ? WHERE id = ?`
      ).run(
        data.author,
        data.eventType,
        data.quote,
        data.rating,
        data.featured ? 1 : 0,
        id
      );
      return this.getTestimonialById(id);
    },

    async deleteTestimonial(id) {
      const info = db.prepare('DELETE FROM testimonials WHERE id = ?').run(id);
      return info.changes > 0;
    },

    async listBookings() {
      return db
        .prepare('SELECT * FROM bookings ORDER BY created_at DESC, id DESC')
        .all()
        .map(serializeBooking);
    },

    async getBookingById(id) {
      const row = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
      return row ? serializeBooking(row) : null;
    },

    async createBooking(data) {
      const referenceCode = await generateReferenceCode();
      const result = db
        .prepare(
          `INSERT INTO bookings (
            reference_code, customer_name, phone, email, messenger_name,
            event_type, event_date, venue_area, guest_count,
            selected_services, color_palette, notes, status, owner_notes,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', '', ?, ?)`
        )
        .run(
          referenceCode,
          data.customerName,
          data.phone,
          data.email,
          data.messengerName,
          data.eventType,
          data.eventDate,
          data.venueArea,
          data.guestCount,
          JSON.stringify(data.selectedServices),
          data.colorPalette,
          data.notes,
          data.createdAt,
          data.updatedAt
        );
      return this.getBookingById(result.lastInsertRowid);
    },

    async updateBooking(id, data) {
      db.prepare('UPDATE bookings SET status = ?, owner_notes = ?, updated_at = ? WHERE id = ?').run(
        data.status,
        data.ownerNotes,
        data.updatedAt,
        id
      );
      return this.getBookingById(id);
    },

    async deleteBooking(id) {
      const info = db.prepare('DELETE FROM bookings WHERE id = ?').run(id);
      return info.changes > 0;
    },
  };
}

function createNeonPostgresStore(connectionString) {
  const sql = neon(connectionString);
  let readyPromise = null;

  async function ensureReady() {
    if (!readyPromise) {
      readyPromise = (async () => {
        await sql`
          CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
          )
        `;
        await sql`
          CREATE TABLE IF NOT EXISTS gallery_items (
            id SERIAL PRIMARY KEY,
            title TEXT NOT NULL,
            caption TEXT NOT NULL DEFAULT '',
            details TEXT NOT NULL DEFAULT '',
            theme_colors TEXT NOT NULL DEFAULT '',
            event_location TEXT NOT NULL DEFAULT '',
            category TEXT NOT NULL,
            image_url TEXT NOT NULL,
            extra_images TEXT NOT NULL DEFAULT '[]',
            alt_text TEXT NOT NULL DEFAULT '',
            featured INTEGER NOT NULL DEFAULT 0,
            sort_order INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
          )
        `;
        await sql`
          CREATE TABLE IF NOT EXISTS services (
            id SERIAL PRIMARY KEY,
            name TEXT NOT NULL,
            slug TEXT UNIQUE NOT NULL,
            short_desc TEXT NOT NULL DEFAULT '',
            price_label TEXT NOT NULL DEFAULT '',
            inclusions TEXT NOT NULL DEFAULT '[]',
            image_url TEXT NOT NULL DEFAULT '',
            icon_name TEXT NOT NULL DEFAULT 'sparkles',
            accent_color TEXT NOT NULL DEFAULT 'blush',
            is_package INTEGER NOT NULL DEFAULT 0,
            sort_order INTEGER NOT NULL DEFAULT 0
          )
        `;
        await sql`
          CREATE TABLE IF NOT EXISTS testimonials (
            id SERIAL PRIMARY KEY,
            author TEXT NOT NULL,
            event_type TEXT NOT NULL DEFAULT '',
            quote TEXT NOT NULL,
            rating INTEGER NOT NULL DEFAULT 5,
            featured INTEGER NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL
          )
        `;
        await sql`
          CREATE TABLE IF NOT EXISTS bookings (
            id SERIAL PRIMARY KEY,
            reference_code TEXT UNIQUE NOT NULL,
            customer_name TEXT NOT NULL,
            phone TEXT NOT NULL,
            email TEXT NOT NULL DEFAULT '',
            messenger_name TEXT NOT NULL DEFAULT '',
            event_type TEXT NOT NULL,
            event_date TEXT NOT NULL,
            venue_area TEXT NOT NULL DEFAULT '',
            guest_count TEXT NOT NULL DEFAULT '',
            selected_services TEXT NOT NULL DEFAULT '[]',
            color_palette TEXT NOT NULL DEFAULT '',
            notes TEXT NOT NULL DEFAULT '',
            status TEXT NOT NULL DEFAULT 'new',
            owner_notes TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
          )
        `;
        await sql`
          CREATE TABLE IF NOT EXISTS owner_sessions (
            token TEXT PRIMARY KEY,
            created_at TEXT NOT NULL,
            expires_at TEXT NOT NULL
          )
        `;

        const settingsRows = await sql`SELECT COUNT(*)::int AS count FROM settings`;
        if ((settingsRows[0]?.count || 0) === 0) {
          await sql`INSERT INTO settings (key, value) VALUES ('site_settings', ${JSON.stringify(DEFAULT_SITE_SETTINGS)}) ON CONFLICT (key) DO NOTHING`;
          await sql`INSERT INTO settings (key, value) VALUES ('owner_pin_hash', ${hashPin('2026')}) ON CONFLICT (key) DO NOTHING`;
        }

        const galleryRows = await sql`SELECT COUNT(*)::int AS count FROM gallery_items`;
        if ((galleryRows[0]?.count || 0) === 0) {
          const now = new Date().toISOString();
          for (const item of DEFAULT_GALLERY) {
            await sql`
              INSERT INTO gallery_items (
                title, caption, details, theme_colors, event_location,
                category, image_url, extra_images, alt_text, featured, sort_order, created_at
              ) VALUES (
                ${item.title}, ${item.caption}, ${item.details || ''}, ${item.theme_colors || ''}, ${item.event_location || ''},
                ${item.category}, ${item.image_url}, ${item.extra_images || '[]'}, ${item.alt_text}, ${item.featured}, ${item.sort_order}, ${now}
              )
            `;
          }
        }

        const serviceRows = await sql`SELECT COUNT(*)::int AS count FROM services`;
        if ((serviceRows[0]?.count || 0) === 0) {
          for (const svc of DEFAULT_SERVICES) {
            await sql`
              INSERT INTO services (name, slug, short_desc, price_label, inclusions, image_url, icon_name, accent_color, is_package, sort_order)
              VALUES (${svc.name}, ${svc.slug}, ${svc.short_desc}, ${svc.price_label}, ${svc.inclusions}, ${svc.image_url || ''}, ${svc.icon_name}, ${svc.accent_color}, ${svc.is_package}, ${svc.sort_order})
              ON CONFLICT (slug) DO NOTHING
            `;
          }
        }

        const testRows = await sql`SELECT COUNT(*)::int AS count FROM testimonials`;
        if ((testRows[0]?.count || 0) === 0) {
          const now = new Date().toISOString();
          for (const t of DEFAULT_TESTIMONIALS) {
            await sql`
              INSERT INTO testimonials (author, event_type, quote, rating, featured, created_at)
              VALUES (${t.author}, ${t.event_type}, ${t.quote}, ${t.rating}, ${t.featured}, ${now})
            `;
          }
        }
      })().catch((err) => {
        readyPromise = null;
        throw err;
      });
    }
    return readyPromise;
  }

  async function generateReferenceCode() {
    for (let i = 0; i < 8; i += 1) {
      const code = `CD-${crypto.randomInt(1000, 9999)}`;
      const rows = await sql`SELECT 1 FROM bookings WHERE reference_code = ${code}`;
      if (rows.length === 0) return code;
    }
    return `CD-${Date.now().toString().slice(-6)}`;
  }

  return {
    mode: 'postgres',
    close: () => {},

    async getSiteSettings() {
      await ensureReady();
      const rows = await sql`SELECT value FROM settings WHERE key = 'site_settings'`;
      return rows[0] ? parseJsonSafe(rows[0].value, {}) : {};
    },

    async saveSiteSettings(nextSettings) {
      await ensureReady();
      const json = JSON.stringify(nextSettings);
      await sql`
        INSERT INTO settings (key, value) VALUES ('site_settings', ${json})
        ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
      `;
      return nextSettings;
    },

    async getOwnerPinHash() {
      await ensureReady();
      const rows = await sql`SELECT value FROM settings WHERE key = 'owner_pin_hash'`;
      return rows[0]?.value || '';
    },

    async setOwnerPinHash(pinHash) {
      await ensureReady();
      await sql`
        INSERT INTO settings (key, value) VALUES ('owner_pin_hash', ${pinHash})
        ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
      `;
    },

    async createSession(token, createdAt, expiresAt) {
      await ensureReady();
      await sql`
        INSERT INTO owner_sessions (token, created_at, expires_at)
        VALUES (${token}, ${createdAt}, ${expiresAt})
      `;
    },

    async hasValidSession(token) {
      await ensureReady();
      const now = new Date().toISOString();
      const rows = await sql`
        SELECT 1 FROM owner_sessions WHERE token = ${token} AND expires_at > ${now}
      `;
      return rows.length > 0;
    },

    async deleteSession(token) {
      await ensureReady();
      await sql`DELETE FROM owner_sessions WHERE token = ${token}`;
    },

    async listGallery() {
      await ensureReady();
      const rows = await sql`SELECT * FROM gallery_items ORDER BY sort_order ASC, id DESC`;
      return rows.map(serializeGalleryItem);
    },

    async getGalleryById(id) {
      await ensureReady();
      const rows = await sql`SELECT * FROM gallery_items WHERE id = ${id}`;
      return rows[0] ? serializeGalleryItem(rows[0]) : null;
    },

    async createGalleryItem(data) {
      await ensureReady();
      const rows = await sql`
        INSERT INTO gallery_items (
          title, caption, details, theme_colors, event_location,
          category, image_url, extra_images, alt_text, featured, sort_order, created_at
        ) VALUES (
          ${data.title}, ${data.caption}, ${data.details}, ${data.themeColors}, ${data.eventLocation},
          ${data.category}, ${data.imageUrl}, ${JSON.stringify(data.extraImages)}, ${data.altText},
          ${data.featured ? 1 : 0}, ${data.sortOrder}, ${data.createdAt}
        )
        RETURNING *
      `;
      return serializeGalleryItem(rows[0]);
    },

    async updateGalleryItem(id, data) {
      await ensureReady();
      const rows = await sql`
        UPDATE gallery_items
        SET title = ${data.title}, caption = ${data.caption}, details = ${data.details},
            theme_colors = ${data.themeColors}, event_location = ${data.eventLocation},
            category = ${data.category}, image_url = ${data.imageUrl},
            extra_images = ${JSON.stringify(data.extraImages)}, alt_text = ${data.altText},
            featured = ${data.featured ? 1 : 0}, sort_order = ${data.sortOrder}
        WHERE id = ${id}
        RETURNING *
      `;
      return rows[0] ? serializeGalleryItem(rows[0]) : null;
    },

    async deleteGalleryItem(id) {
      await ensureReady();
      const rows = await sql`DELETE FROM gallery_items WHERE id = ${id} RETURNING id`;
      return rows.length > 0;
    },

    async listServices() {
      await ensureReady();
      const rows = await sql`SELECT * FROM services ORDER BY sort_order ASC, id ASC`;
      return rows.map(serializeService);
    },

    async getServiceById(id) {
      await ensureReady();
      const rows = await sql`SELECT * FROM services WHERE id = ${id}`;
      return rows[0] ? serializeService(rows[0]) : null;
    },

    async createService(data) {
      await ensureReady();
      const rows = await sql`
        INSERT INTO services (name, slug, short_desc, price_label, inclusions, image_url, icon_name, accent_color, is_package, sort_order)
        VALUES (
          ${data.name}, ${data.slug}, ${data.shortDesc}, ${data.priceLabel},
          ${JSON.stringify(data.inclusions)}, ${data.imageUrl}, ${data.iconName},
          ${data.accentColor}, ${data.isPackage ? 1 : 0}, ${data.sortOrder}
        )
        RETURNING *
      `;
      return serializeService(rows[0]);
    },

    async updateService(id, data) {
      await ensureReady();
      const rows = await sql`
        UPDATE services
        SET name = ${data.name}, short_desc = ${data.shortDesc}, price_label = ${data.priceLabel},
            inclusions = ${JSON.stringify(data.inclusions)}, image_url = ${data.imageUrl},
            icon_name = ${data.iconName}, accent_color = ${data.accentColor},
            is_package = ${data.isPackage ? 1 : 0}, sort_order = ${data.sortOrder}
        WHERE id = ${id}
        RETURNING *
      `;
      return rows[0] ? serializeService(rows[0]) : null;
    },

    async deleteService(id) {
      await ensureReady();
      const rows = await sql`DELETE FROM services WHERE id = ${id} RETURNING id`;
      return rows.length > 0;
    },

    async listTestimonials() {
      await ensureReady();
      const rows = await sql`SELECT * FROM testimonials ORDER BY id DESC`;
      return rows.map(serializeTestimonial);
    },

    async getTestimonialById(id) {
      await ensureReady();
      const rows = await sql`SELECT * FROM testimonials WHERE id = ${id}`;
      return rows[0] ? serializeTestimonial(rows[0]) : null;
    },

    async createTestimonial(data) {
      await ensureReady();
      const rows = await sql`
        INSERT INTO testimonials (author, event_type, quote, rating, featured, created_at)
        VALUES (${data.author}, ${data.eventType}, ${data.quote}, ${data.rating}, ${data.featured ? 1 : 0}, ${data.createdAt})
        RETURNING *
      `;
      return serializeTestimonial(rows[0]);
    },

    async updateTestimonial(id, data) {
      await ensureReady();
      const rows = await sql`
        UPDATE testimonials
        SET author = ${data.author}, event_type = ${data.eventType}, quote = ${data.quote},
            rating = ${data.rating}, featured = ${data.featured ? 1 : 0}
        WHERE id = ${id}
        RETURNING *
      `;
      return rows[0] ? serializeTestimonial(rows[0]) : null;
    },

    async deleteTestimonial(id) {
      await ensureReady();
      const rows = await sql`DELETE FROM testimonials WHERE id = ${id} RETURNING id`;
      return rows.length > 0;
    },

    async listBookings() {
      await ensureReady();
      const rows = await sql`SELECT * FROM bookings ORDER BY created_at DESC, id DESC`;
      return rows.map(serializeBooking);
    },

    async getBookingById(id) {
      await ensureReady();
      const rows = await sql`SELECT * FROM bookings WHERE id = ${id}`;
      return rows[0] ? serializeBooking(rows[0]) : null;
    },

    async createBooking(data) {
      await ensureReady();
      const referenceCode = await generateReferenceCode();
      const rows = await sql`
        INSERT INTO bookings (
          reference_code, customer_name, phone, email, messenger_name,
          event_type, event_date, venue_area, guest_count,
          selected_services, color_palette, notes, status, owner_notes,
          created_at, updated_at
        ) VALUES (
          ${referenceCode}, ${data.customerName}, ${data.phone}, ${data.email}, ${data.messengerName},
          ${data.eventType}, ${data.eventDate}, ${data.venueArea}, ${data.guestCount},
          ${JSON.stringify(data.selectedServices)}, ${data.colorPalette}, ${data.notes},
          'new', '', ${data.createdAt}, ${data.updatedAt}
        )
        RETURNING *
      `;
      return serializeBooking(rows[0]);
    },

    async updateBooking(id, data) {
      await ensureReady();
      const rows = await sql`
        UPDATE bookings
        SET status = ${data.status}, owner_notes = ${data.ownerNotes}, updated_at = ${data.updatedAt}
        WHERE id = ${id}
        RETURNING *
      `;
      return rows[0] ? serializeBooking(rows[0]) : null;
    },

    async deleteBooking(id) {
      await ensureReady();
      const rows = await sql`DELETE FROM bookings WHERE id = ${id} RETURNING id`;
      return rows.length > 0;
    },
  };
}

export function createStore({ dbPath, postgresUrl } = {}) {
  const conn = postgresUrl ?? process.env.POSTGRES_URL ?? process.env.DATABASE_URL ?? '';
  if (conn && !dbPath) {
    return createNeonPostgresStore(conn);
  }
  return createSqliteStore(dbPath || ':memory:');
}
