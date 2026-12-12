export interface SiteSettings {
  businessName: string;
  ownerName?: string;
  ownerAvatarUrl?: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroBadge: string;
  heroImageUrl: string;
  heroImageAlt: string;
  phone: string;
  email: string;
  facebookUrl: string;
  messengerUrl: string;
  serviceArea: string;
  bookingTurnaround: string;
  ctaHeadline: string;
  ctaSubheadline: string;
}

export type GalleryCategory =
  | 'Birthdays'
  | 'Weddings & Engagements'
  | 'Christenings'
  | "Kids' Parties"
  | 'Christmas & Special Events';

export interface GalleryItem {
  id: number;
  title: string;
  caption: string;
  details?: string;
  themeColors?: string;
  eventLocation?: string;
  category: GalleryCategory;
  imageUrl: string;
  images?: string[];
  altText: string;
  featured: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface ServiceItem {
  id: number;
  name: string;
  slug: string;
  shortDesc: string;
  priceLabel: string;
  inclusions: string[];
  imageUrl?: string;
  iconName: string;
  accentColor: 'blush' | 'lavender' | 'peach' | 'butter' | string;
  isPackage: boolean;
  sortOrder: number;
}

export interface Testimonial {
  id: number;
  author: string;
  eventType: string;
  quote: string;
  rating: number;
  featured: boolean;
  createdAt: string;
}

export type BookingStatus = 'new' | 'contacted' | 'confirmed' | 'completed' | 'archived';

export interface Booking {
  id: number;
  referenceCode: string;
  customerName: string;
  phone: string;
  email: string;
  messengerName: string;
  eventType: string;
  eventDate: string;
  venueArea: string;
  guestCount: string;
  selectedServices: string[];
  colorPalette: string;
  notes: string;
  status: BookingStatus;
  ownerNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicSiteData {
  settings: SiteSettings;
  gallery: GalleryItem[];
  services: ServiceItem[];
  testimonials: Testimonial[];
}
