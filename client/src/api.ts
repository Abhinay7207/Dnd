import type { Booking, BookingStatus, GalleryItem, PublicSiteData, ServiceItem, SiteSettings, Testimonial } from './types';

async function requestJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

function authHeaders(token: string, isJson = true): HeadersInit {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };
  if (isJson) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

export const api = {
  getPublicSite(): Promise<PublicSiteData> {
    return requestJson<PublicSiteData>('/api/public/site');
  },

  createBooking(payload: {
    customerName: string;
    phone: string;
    email?: string;
    messengerName?: string;
    eventType: string;
    eventDate: string;
    venueArea?: string;
    guestCount?: string;
    selectedServices: string[];
    colorPalette?: string;
    notes?: string;
  }): Promise<{ booking: Booking }> {
    return requestJson<{ booking: Booking }>('/api/public/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  },

  ownerLogin(pin: string): Promise<{ token: string; expiresAt: string }> {
    return requestJson('/api/owner/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin }),
    });
  },

  ownerLogout(token: string): Promise<{ ok: boolean }> {
    return requestJson('/api/owner/logout', {
      method: 'POST',
      headers: authHeaders(token),
    });
  },

  checkOwnerSession(token: string): Promise<{ authenticated: boolean }> {
    return requestJson('/api/owner/session', {
      headers: authHeaders(token, false),
    });
  },

  getOwnerBookings(token: string, status = 'all', q = ''): Promise<{ bookings: Booking[] }> {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (q) params.set('q', q);
    return requestJson(`/api/owner/bookings?${params.toString()}`, {
      headers: authHeaders(token, false),
    });
  },

  updateOwnerBooking(
    token: string,
    id: number,
    payload: { status?: BookingStatus; ownerNotes?: string }
  ): Promise<{ booking: Booking }> {
    return requestJson(`/api/owner/bookings/${id}`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
  },

  deleteOwnerBooking(token: string, id: number): Promise<{ ok: boolean }> {
    return requestJson(`/api/owner/bookings/${id}`, {
      method: 'DELETE',
      headers: authHeaders(token, false),
    });
  },

  createGalleryItem(token: string, formData: FormData): Promise<{ item: GalleryItem }> {
    return requestJson('/api/owner/gallery', {
      method: 'POST',
      headers: authHeaders(token, false),
      body: formData,
    });
  },

  updateGalleryItem(token: string, id: number, formData: FormData): Promise<{ item: GalleryItem }> {
    return requestJson(`/api/owner/gallery/${id}`, {
      method: 'PUT',
      headers: authHeaders(token, false),
      body: formData,
    });
  },

  deleteGalleryItem(token: string, id: number): Promise<{ ok: boolean }> {
    return requestJson(`/api/owner/gallery/${id}`, {
      method: 'DELETE',
      headers: authHeaders(token, false),
    });
  },

  createService(token: string, payload: FormData | Partial<ServiceItem>): Promise<{ service: ServiceItem }> {
    const isForm = payload instanceof FormData;
    return requestJson('/api/owner/services', {
      method: 'POST',
      headers: authHeaders(token, !isForm),
      body: isForm ? payload : JSON.stringify(payload),
    });
  },

  updateService(
    token: string,
    id: number,
    payload: FormData | Partial<ServiceItem>
  ): Promise<{ service: ServiceItem }> {
    const isForm = payload instanceof FormData;
    return requestJson(`/api/owner/services/${id}`, {
      method: 'PUT',
      headers: authHeaders(token, !isForm),
      body: isForm ? payload : JSON.stringify(payload),
    });
  },

  deleteService(token: string, id: number): Promise<{ ok: boolean }> {
    return requestJson(`/api/owner/services/${id}`, {
      method: 'DELETE',
      headers: authHeaders(token, false),
    });
  },

  createTestimonial(token: string, payload: Partial<Testimonial>): Promise<{ testimonial: Testimonial }> {
    return requestJson('/api/owner/testimonials', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
  },

  updateTestimonial(token: string, id: number, payload: Partial<Testimonial>): Promise<{ testimonial: Testimonial }> {
    return requestJson(`/api/owner/testimonials/${id}`, {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
  },

  deleteTestimonial(token: string, id: number): Promise<{ ok: boolean }> {
    return requestJson(`/api/owner/testimonials/${id}`, {
      method: 'DELETE',
      headers: authHeaders(token, false),
    });
  },

  updateSettings(
    token: string,
    payload: Partial<SiteSettings> & { newPin?: string }
  ): Promise<{ settings: SiteSettings }> {
    return requestJson('/api/owner/settings', {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
  },

  uploadOwnerAvatar(token: string, file: File): Promise<{ settings: SiteSettings }> {
    const formData = new FormData();
    formData.append('avatar', file);
    return requestJson('/api/owner/avatar', {
      method: 'POST',
      headers: authHeaders(token, false),
      body: formData,
    });
  },
};
