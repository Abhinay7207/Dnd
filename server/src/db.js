import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { seedIfEmpty } from './seed.js';

function ensureColumn(db, tableName, columnName, columnDef) {
  const cols = db.prepare(`PRAGMA table_info(${tableName})`).all();
  const exists = cols.some((col) => col.name === columnName);
  if (!exists) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnDef};`);
  }
}

export function initDatabase(dbPath) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS gallery_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      caption TEXT NOT NULL,
      details TEXT NOT NULL DEFAULT '',
      theme_colors TEXT NOT NULL DEFAULT '',
      event_location TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL,
      image_url TEXT NOT NULL,
      extra_images TEXT NOT NULL DEFAULT '[]',
      alt_text TEXT NOT NULL,
      featured INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      short_desc TEXT NOT NULL,
      price_label TEXT NOT NULL,
      inclusions TEXT NOT NULL,
      image_url TEXT NOT NULL DEFAULT '',
      icon_name TEXT NOT NULL,
      accent_color TEXT NOT NULL,
      is_package INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS testimonials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      author TEXT NOT NULL,
      event_type TEXT NOT NULL,
      quote TEXT NOT NULL,
      rating INTEGER NOT NULL DEFAULT 5,
      featured INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_code TEXT UNIQUE NOT NULL,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      messenger_name TEXT NOT NULL DEFAULT '',
      event_type TEXT NOT NULL,
      event_date TEXT NOT NULL,
      venue_area TEXT NOT NULL DEFAULT '',
      guest_count TEXT NOT NULL DEFAULT '',
      selected_services TEXT NOT NULL,
      color_palette TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'new',
      owner_notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS owner_sessions (
      token TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );
  `);

  // Safe migrations for existing databases
  ensureColumn(db, 'gallery_items', 'details', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'gallery_items', 'theme_colors', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'gallery_items', 'event_location', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'gallery_items', 'extra_images', "TEXT NOT NULL DEFAULT '[]'");
  ensureColumn(db, 'services', 'image_url', "TEXT NOT NULL DEFAULT ''");

  const defaultServicePhotos = {
    'balloon-garlands': '/images/real-wedding-peach.jpg',
    'glowing-backdrops': '/images/real-birthday-arch.jpg',
    'teddy-cutouts': '/images/real-christening-teddy.jpg',
    'themed-props': '/images/real-kids-racing.jpg',
    'sweet-tea-party-package': '/images/real-christening-teddy.jpg',
    'glow-garland-grand': '/images/real-kids-tasha.jpg',
  };
  const backfillStmt = db.prepare(
    "UPDATE services SET image_url = ? WHERE slug = ? AND (image_url IS NULL OR image_url = '')"
  );
  for (const [slug, url] of Object.entries(defaultServicePhotos)) {
    backfillStmt.run(url, slug);
  }

  seedIfEmpty(db);
  return db;
}
