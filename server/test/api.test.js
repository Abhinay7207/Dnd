import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../src/app.js';

function startTestServer() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'carls-dnd-test-'));
  const app = createApp({
    dbPath: path.join(tmpDir, 'test.db'),
    uploadsDir: path.join(tmpDir, 'uploads'),
  });
  return new Promise((resolve) => {
    const server = app.listen(0, () => {
      const { port } = server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${port}`,
        close: () => {
          app.locals.closeStreams?.();
          app.locals.store?.close?.();
          server.close();
          fs.rmSync(tmpDir, { recursive: true, force: true });
        },
      });
    });
  });
}

test('public site data, booking flow, and owner management work end-to-end', async () => {
  const srv = await startTestServer();
  try {
    // 1. Public site data
    const siteRes = await fetch(`${srv.baseUrl}/api/public/site`);
    assert.equal(siteRes.status, 200);
    const site = await siteRes.json();
    assert.equal(site.settings.businessName, "Carl's D&D");
    assert.ok(site.gallery.length >= 4);
    assert.ok(site.services.length >= 4);
    assert.ok(site.testimonials.length >= 2);

    // 2. Customer creates a booking
    const badRes = await fetch(`${srv.baseUrl}/api/public/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customerName: 'Mia' }),
    });
    assert.equal(badRes.status, 400);

    const bookRes = await fetch(`${srv.baseUrl}/api/public/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: 'Mia Chen',
        phone: '0411 222 333',
        eventType: 'Birthdays',
        eventDate: '2027-04-20',
        selectedServices: ['Organic Balloon Garlands'],
        colorPalette: 'Blush & Cream',
        notes: 'Teddy bear theme please!',
      }),
    });
    assert.equal(bookRes.status, 201);
    const { booking } = await bookRes.json();
    assert.match(booking.referenceCode, /^CD-\d+/);
    assert.equal(booking.status, 'new');

    // 3. Owner endpoints reject unauthenticated access
    const unauthRes = await fetch(`${srv.baseUrl}/api/owner/bookings`);
    assert.equal(unauthRes.status, 401);

    // 4. Owner login with wrong PIN vs right PIN
    const wrongPin = await fetch(`${srv.baseUrl}/api/owner/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: '0000' }),
    });
    assert.equal(wrongPin.status, 401);

    const loginRes = await fetch(`${srv.baseUrl}/api/owner/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: '2026' }),
    });
    assert.equal(loginRes.status, 200);
    const { token } = await loginRes.json();
    assert.ok(token);

    // 5. Owner lists and updates booking status
    const listRes = await fetch(`${srv.baseUrl}/api/owner/bookings`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(listRes.status, 200);
    const { bookings } = await listRes.json();
    assert.ok(bookings.some((b) => b.referenceCode === booking.referenceCode));

    const patchRes = await fetch(`${srv.baseUrl}/api/owner/bookings/${booking.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status: 'confirmed', ownerNotes: 'Deposit paid via Messenger' }),
    });
    assert.equal(patchRes.status, 200);
    const patched = await patchRes.json();
    assert.equal(patched.booking.status, 'confirmed');
    assert.equal(patched.booking.ownerNotes, 'Deposit paid via Messenger');

    // 6. Owner creates multi-photo event with rich details, edits it, edits a plan, and deletes the test event
    const galleryRes = await fetch(`${srv.baseUrl}/api/owner/gallery`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: 'Pastel Bear Picnic',
        caption: 'Cozy outdoor setup',
        details: 'Full teddy picnic with 3m pastel garland and low wooden tables.',
        themeColors: 'Blush, Cream & Lavender',
        eventLocation: 'Sunny Park',
        category: "Kids' Parties",
        imageUrls: ['/images/real-kids-tasha.jpg', '/images/real-christening-teddy.jpg'],
        featured: true,
      }),
    });
    assert.equal(galleryRes.status, 201);
    const createdGallery = await galleryRes.json();
    assert.equal(createdGallery.item.title, 'Pastel Bear Picnic');
    assert.equal(createdGallery.item.images.length, 2);
    assert.equal(createdGallery.item.themeColors, 'Blush, Cream & Lavender');

    const editGalleryRes = await fetch(`${srv.baseUrl}/api/owner/gallery/${createdGallery.item.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: 'Pastel Bear Picnic Deluxe',
        details: 'Updated full story with glowing neon sign.',
        existingImages: ['/images/real-kids-tasha.jpg'],
      }),
    });
    assert.equal(editGalleryRes.status, 200);
    const editedGallery = await editGalleryRes.json();
    assert.equal(editedGallery.item.title, 'Pastel Bear Picnic Deluxe');
    assert.equal(editedGallery.item.images.length, 1);

    // Edit existing plan/service
    const firstSvc = site.services[0];
    const editSvcRes = await fetch(`${srv.baseUrl}/api/owner/services/${firstSvc.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        priceLabel: 'From $195',
        imageUrl: '/images/real-birthday-arch.jpg',
        inclusions: ['Updated 3m pastel garland', 'Full delivery & setup'],
      }),
    });
    assert.equal(editSvcRes.status, 200);
    const editedSvc = await editSvcRes.json();
    assert.equal(editedSvc.service.priceLabel, 'From $195');
    assert.equal(editedSvc.service.imageUrl, '/images/real-birthday-arch.jpg');
    assert.equal(editedSvc.service.inclusions.length, 2);

    // 7. Live SSE stream receives new customer booking with full details immediately
    const streamController = new AbortController();
    const sseRes = await fetch(`${srv.baseUrl}/api/owner/stream?token=${encodeURIComponent(token)}`, {
      signal: streamController.signal,
    });
    assert.equal(sseRes.status, 200);
    const reader = sseRes.body.getReader();
    const decoder = new TextDecoder();
    await reader.read(); // connected event

    const liveBookRes = await fetch(`${srv.baseUrl}/api/public/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: 'Lina Cruz',
        phone: '0917 555 8899',
        email: 'lina@example.com',
        messengerName: 'Lina C.',
        eventType: 'Christmas & Special Events',
        eventDate: '2026-12-24',
        venueArea: 'Iligan Pavilion',
        guestCount: '45 guests',
        selectedServices: ['Glowing Backdrops & Neon Signs'],
        colorPalette: 'Blue & Silver',
        notes: 'Denim & Diamond look!',
      }),
    });
    assert.equal(liveBookRes.status, 201);
    const chunk = await reader.read();
    const sseText = decoder.decode(chunk.value);
    assert.match(sseText, /event: booking_created/);
    assert.match(sseText, /Lina Cruz/);
    assert.match(sseText, /Iligan Pavilion/);
    streamController.abort();

    const delGallery = await fetch(`${srv.baseUrl}/api/owner/gallery/${createdGallery.item.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(delGallery.status, 200);
  } finally {
    srv.close();
  }
});
