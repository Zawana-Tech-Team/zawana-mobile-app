export type DeepLinkDestination = { role: 'member' | 'coach'; href: { pathname: '/(member)/bookings/[id]' | '/(member)/courses' | '/(member)/bookings' | '/(member)/membership' | '/(member)/payments' | '/(member)/attendance' | '/(staff)/bookings' | '/(staff)/calendar' | '/(staff)/sessions/[id]'; params?: Record<string, string> } };
const safeId = (id: string | null): id is string => !!id && /^[A-Za-z0-9_-]{1,160}$/.test(id);
/** Incoming links select a screen only. Every destination still reads through the authenticated API. */
export function deepLinkDestination(raw: string): DeepLinkDestination | null {
 try {
  const url = new URL(raw);
  if (url.username || url.password) return null;
  const native = ['zawana:', 'zawanamobileapp:'].includes(url.protocol);
  if (!native && !(url.protocol === 'https:' && ['thezawana.com','www.thezawana.com'].includes(url.hostname) && !url.port)) return null;
  const route = native ? '/' + [url.hostname, url.pathname.replace(/^\//, '')].filter(Boolean).join('/') : url.pathname;
  const path = route.replace(/\/$/, '') || '/', id = url.searchParams.get('id');
  if (path === '/coach/calendar' || path === '/coach/schedule') return { role: 'coach', href: { pathname: '/(staff)/calendar' } };
  if (path === '/coach/bookings') return { role: 'coach', href: { pathname: '/(staff)/bookings', ...(url.searchParams.has('proposal') ? { params: { section: 'replacements' } } : {}) } };
  const coachBooking = path.match(/^\/coach\/bookings\/([A-Za-z0-9_-]{1,160})$/);
  if (coachBooking) return { role: 'coach', href: { pathname: '/(staff)/sessions/[id]', params: { id: coachBooking[1] } } };
  if (path === '/membership' || path === '/packages') return { role: 'member', href: { pathname: '/(member)/membership' } };
  if (path === '/attendance') return { role: 'member', href: { pathname: '/(member)/attendance' } };
  if (path === '/payments') { const receiptId = url.searchParams.get('receiptId'); return { role: 'member', href: { pathname: '/(member)/payments', ...(safeId(receiptId) ? { params: { receiptId } } : {}) } }; }
  if (path === '/requests') return { role: 'member', href: { pathname: '/(member)/bookings', params: { section: 'requests' } } };
  if (path === '/bookings' && url.searchParams.has('request')) return { role: 'member', href: { pathname: '/(member)/bookings', params: { section: 'requests' } } };
  const booking = path.match(/^\/bookings\/([A-Za-z0-9_-]{1,160})$/);
  if (booking || path === '/bookings' && safeId(id)) return { role: 'member', href: { pathname: url.searchParams.get('kind') === 'private_course' ? '/(member)/courses' : '/(member)/bookings/[id]', params: { id: booking?.[1] ?? id! } } };
  if (path === '/bookings') return { role: 'member', href: { pathname: '/(member)/bookings' } };
  if (path === '/courses' || path === '/private-course') return { role: 'member', href: { pathname: '/(member)/courses', ...(safeId(id) ? { params: { id } } : {}) } };
  return null;
 } catch { return null; }
}
