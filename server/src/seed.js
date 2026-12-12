import { hashPin } from './auth.js';

export const DEFAULT_SITE_SETTINGS = {
  businessName: "Carl's D&D",
  ownerName: 'Carl',
  ownerAvatarUrl: '',
  heroHeadline: 'Sweet, cozy parties for your little ones.',
  heroSubheadline:
    'Handcrafted pastel balloon garlands, warm glowing backdrops, neon signs, and cuddly teddy bear cutouts styled with love for birthdays, weddings, christenings & kids’ parties.',
  heroBadge: 'Bespoke Pastel Event Styling',
  heroImageUrl: '/images/real-birthday-arch.jpg',
  heroImageAlt: 'Glowing pink and gold draped birthday arch with Happy Birthday neon sign and rose florals by Carl\'s D&D',
  phone: '',
  email: '',
  facebookUrl: 'https://www.facebook.com/',
  messengerUrl: 'https://m.me/',
  serviceArea: 'Full delivery, setup & pack-down included',
  bookingTurnaround: 'Thank you! We will review your date and message you back soon.',
  ctaHeadline: 'Ready to make your celebration glow?',
  ctaSubheadline: 'Reserve your date in under 2 minutes — no payment needed upfront.',
};

export const DEFAULT_GALLERY = [
  {
    title: 'Denim Vibes, Diamond Nights — Christmas Party 2026',
    caption: 'Midnight navy & denim striped backlit arches with metallic blue & silver balloons and diamond props.',
    details: 'Styled for the Delta Christmas Party 2026 featuring glowing perimeter arches, denim-stripe drapery, metallic royal blue & chrome silver organic balloon garlands, faceted diamond cutouts, and warm bulb floor lamps.',
    theme_colors: 'Denim Blue, Royal Blue & Chrome Silver',
    event_location: 'Indoor Function Hall',
    category: 'Christmas & Special Events',
    image_url: '/images/real-christmas-denim-diamond.jpg',
    extra_images: '[]',
    alt_text: 'Delta Christmas Party 2026 backdrop reading Denim Vibes Diamond Nights with glowing arches, blue and silver balloons, and diamond props',
    featured: 1,
    sort_order: 1,
  },
  {
    title: 'Rose & Pink Glow Birthday Arch',
    caption: 'Backlit glowing arch with pink satin draping, fresh-look rose bouquets, gold plinth, and Happy Birthday neon.',
    details: 'Styled for an intimate indoor birthday dinner with warm perimeter LED arch lighting, blush satin draping, silk rose clusters, a gold-shimmer cake plinth, and our signature glowing Happy Birthday neon sign.',
    theme_colors: 'Blush Pink, Rose & Gold',
    event_location: 'Indoor Function Room',
    category: 'Birthdays',
    image_url: '/images/real-birthday-arch.jpg',
    extra_images: '[]',
    alt_text: 'Glowing pink and red arched backdrop with silk draping, rose florals, gold cake plinth, and Happy Birthday neon sign',
    featured: 1,
    sort_order: 2,
  },
  {
    title: 'Pink Teddy Bear Christening',
    caption: 'Blush & white organic balloon garland, twin pink plinths, butterfly accent, and our sweet pink-bow teddy bear cutout.',
    details: 'A soft garden christening celebration for Vanellope Mae featuring twin pastel pink and white arches, layered organic balloons, butterfly accents, floral arrangements, glowing tree lamps, and our signature pink-bow teddy cutout.',
    theme_colors: 'Blush Pink, Ivory & White',
    event_location: 'Garden Courtyard',
    category: 'Christenings',
    image_url: '/images/real-christening-teddy.jpg',
    extra_images: '[]',
    alt_text: 'Christening backdrop for Vanellope Mae with blush and white balloon garland, butterfly cutout, pink plinths, and teddy bear prop',
    featured: 1,
    sort_order: 3,
  },
  {
    title: 'Peach & Champagne Couple Backdrop',
    caption: 'Warm peach and cream balloon garland framing a glowing draped arch with dried palm floral accents.',
    details: 'Romantic engagement & couple backdrop styled for Jaymar & Yna with warm backlit framing, flowing peach drapery, matte peach & pearl white balloon clusters, dried palm floral fan, and glowing floor lamps.',
    theme_colors: 'Peach, Champagne & Ivory',
    event_location: 'Reception Hall',
    category: 'Weddings & Engagements',
    image_url: '/images/real-wedding-peach.jpg',
    extra_images: '[]',
    alt_text: 'Engagement and wedding backdrop for Jaymar and Yna with peach and white balloon garland, glowing arch, and floral palm fan',
    featured: 1,
    sort_order: 4,
  },
  {
    title: 'Lavender & Pink Star 9th Birthday',
    caption: 'Backlit lilac & pink draped backdrop with glitter stars, music notes, Happy Birthday neon, and purple cake plinth.',
    details: 'Custom popstar-themed 9th birthday setup for Tasha with a glowing lilac and bubblegum-pink panel, glitter star & music note accents, Happy Birthday neon sign, and matching purple cake plinth.',
    theme_colors: 'Lavender, Lilac & Pink',
    event_location: 'Home Celebration',
    category: "Kids' Parties",
    image_url: '/images/real-kids-tasha.jpg',
    extra_images: '[]',
    alt_text: 'Tasha 9th birthday setup with pink and lavender balloon garlands, glitter stars, music notes, and glowing Happy Birthday neon sign',
    featured: 0,
    sort_order: 5,
  },
  {
    title: 'The Fast-One Racing 1st Birthday',
    caption: 'Blue, white & yellow balloon arch with glowing marquee 1, checkered flags, traffic light prop, and cake plinth.',
    details: 'High-energy Route 66 "The Fast-One" 1st birthday setup for Klint Charles featuring an illuminated marquee #1, custom checkered flags, traffic light standee, racing cones, and blue/yellow/white balloon garlands.',
    theme_colors: 'Royal Blue, Yellow & White',
    event_location: 'Outdoor Covered Pavilion',
    category: "Kids' Parties",
    image_url: '/images/real-kids-racing.jpg',
    extra_images: '[]',
    alt_text: 'First birthday racing theme backdrop for Klint Charles with marquee number 1, traffic light prop, and blue yellow white balloon garland',
    featured: 0,
    sort_order: 6,
  },
];

export const DEFAULT_SERVICES = [
  {
    name: 'Organic Balloon Garlands',
    slug: 'balloon-garlands',
    short_desc:
      'Custom color-matched garlands in matte pastels, pearl finishes, and airy clusters tailored to your room.',
    price_label: 'From $180',
    image_url: '/images/real-wedding-peach.jpg',
    inclusions: JSON.stringify([
      'Custom 2m–4m pastel balloon garland',
      'Choice of up to 4 bespoke colors',
      'Full delivery & gentle wall-safe hanging',
    ]),
    icon_name: 'balloon',
    accent_color: 'blush',
    is_package: 0,
    sort_order: 1,
  },
  {
    name: 'Glowing Backdrops & Neon Signs',
    slug: 'glowing-backdrops',
    short_desc:
      'Warm backlit arch panels and playful LED neon signs ("Oh Baby", "Happy Birthday", hearts & moons) that make photos shine.',
    price_label: 'From $240',
    image_url: '/images/real-birthday-arch.jpg',
    inclusions: JSON.stringify([
      'Soft-glow LED arch backdrop panel',
      'Choice of custom neon sign or monogram',
      'Coordinated cake plinth & setup',
    ]),
    icon_name: 'sparkles',
    accent_color: 'lavender',
    is_package: 0,
    sort_order: 2,
  },
  {
    name: 'Teddy Bear & Character Cutouts',
    slug: 'teddy-cutouts',
    short_desc:
      'Life-size pastel teddy bears, bunnies, clouds, castles, and storybook character standees kids adore.',
    price_label: 'From $95',
    image_url: '/images/real-christening-teddy.jpg',
    inclusions: JSON.stringify([
      'Freestanding plush or illustrated standee',
      'Themed prop accents & soft floor rug',
      'Easy add-on to any backdrop',
    ]),
    icon_name: 'heart',
    accent_color: 'peach',
    is_package: 0,
    sort_order: 3,
  },
  {
    name: 'Themed Props & Sweet Tables',
    slug: 'themed-props',
    short_desc:
      'Scalloped dessert plinths, pastel fabric bunting, low picnic tables, and cozy cushions for little tea parties.',
    price_label: 'From $160',
    image_url: '/images/real-kids-racing.jpg',
    inclusions: JSON.stringify([
      'Set of 3 pastel cake & treat plinths',
      'Coordinated bunting & table styling',
      'Optional kids’ picnic cushions & low table',
    ]),
    icon_name: 'gift',
    accent_color: 'butter',
    is_package: 0,
    sort_order: 4,
  },
  {
    name: 'Sweet Tea Party Package',
    slug: 'sweet-tea-party-package',
    short_desc:
      'Our cozy bestseller for 1st birthdays, christenings & kids’ tea parties — everything styled in one seamless visit.',
    price_label: '$390 Package',
    image_url: '/images/real-christening-teddy.jpg',
    inclusions: JSON.stringify([
      '2.2m arch backdrop + 3m organic balloon garland',
      'Teddy bear or character cutout prop',
      '2 cake plinths + delivery, styling & pack-down',
    ]),
    icon_name: 'crown',
    accent_color: 'blush',
    is_package: 1,
    sort_order: 5,
  },
  {
    name: 'Glow & Garland Grand Setup',
    slug: 'glow-garland-grand',
    short_desc:
      'Made for milestone birthdays, engagements & weddings with a luminous twin-arch focal point.',
    price_label: '$560 Package',
    image_url: '/images/real-kids-tasha.jpg',
    inclusions: JSON.stringify([
      'Glowing LED arch + secondary sail panel',
      '4m luxury balloon garland + silk florals',
      'Neon sign + 3 plinths + full setup & pack-down',
    ]),
    icon_name: 'stars',
    accent_color: 'lavender',
    is_package: 1,
    sort_order: 6,
  },
];

export const DEFAULT_TESTIMONIALS = [
  {
    author: 'Hannah M.',
    event_type: "Daughter's 1st Birthday",
    quote:
      'Carl turned our living room into a pastel wonderland! Everyone asked where the teddy bear arch and glowing moon came from, and booking took less than two minutes on my phone.',
    rating: 5,
    featured: 1,
  },
  {
    author: 'Chloe & Liam',
    event_type: 'Engagement Party',
    quote:
      'So warm, gentle, and stress-free. The lavender and blush glowing backdrop looked straight out of a magazine, and she handled setup and pack-down quietly while we got ready.',
    rating: 5,
    featured: 1,
  },
  {
    author: 'Sophie T.',
    event_type: 'Baby Christening',
    quote:
      'The soft butter-yellow balloons and cloud props felt like a cozy nursery dream. Carl listened to every little detail and sent photos right before we arrived at the hall.',
    rating: 5,
    featured: 1,
  },
];

export function seedIfEmpty(db) {
  const settingsCount = db.prepare('SELECT COUNT(*) AS count FROM settings').get().count;
  if (settingsCount === 0) {
    const insertSetting = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
    insertSetting.run('site_settings', JSON.stringify(DEFAULT_SITE_SETTINGS));
    insertSetting.run('owner_pin_hash', hashPin('2026'));
  }

  const galleryCount = db.prepare('SELECT COUNT(*) AS count FROM gallery_items').get().count;
  if (galleryCount === 0) {
    const insertGallery = db.prepare(
      `INSERT INTO gallery_items (
        title, caption, details, theme_colors, event_location,
        category, image_url, extra_images, alt_text, featured, sort_order, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const now = new Date().toISOString();
    for (const item of DEFAULT_GALLERY) {
      insertGallery.run(
        item.title,
        item.caption,
        item.details || '',
        item.theme_colors || '',
        item.event_location || '',
        item.category,
        item.image_url,
        item.extra_images || '[]',
        item.alt_text,
        item.featured,
        item.sort_order,
        now
      );
    }
  }

  const servicesCount = db.prepare('SELECT COUNT(*) AS count FROM services').get().count;
  if (servicesCount === 0) {
    const insertService = db.prepare(
      `INSERT INTO services (name, slug, short_desc, price_label, inclusions, image_url, icon_name, accent_color, is_package, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const svc of DEFAULT_SERVICES) {
      insertService.run(
        svc.name,
        svc.slug,
        svc.short_desc,
        svc.price_label,
        svc.inclusions,
        svc.image_url || '',
        svc.icon_name,
        svc.accent_color,
        svc.is_package,
        svc.sort_order
      );
    }
  }

  const testimonialsCount = db.prepare('SELECT COUNT(*) AS count FROM testimonials').get().count;
  if (testimonialsCount === 0) {
    const insertTestimonial = db.prepare(
      `INSERT INTO testimonials (author, event_type, quote, rating, featured, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    const now = new Date().toISOString();
    for (const t of DEFAULT_TESTIMONIALS) {
      insertTestimonial.run(t.author, t.event_type, t.quote, t.rating, t.featured, now);
    }
  }

  // Keep bookings table genuinely empty until real customers submit requests
}
