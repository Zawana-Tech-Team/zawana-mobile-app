import type { AuthApi } from '@/auth/api';
import type { Notification } from '@/coach/domain';
import { memberBookingHref } from '@/booking/member-navigation';
import { notificationDestination } from './presentation';
export async function notificationHref(api: Pick<AuthApi, 'getPrivateCourseBookings'>, item: Notification, role: string) {
 if (role === 'coach') {
  const path = item.link?.split(/[?#]/)[0];
  if (path === '/coach/calendar' || path === '/coach/schedule') return '/(staff)/calendar' as const;
  if (path !== '/coach/bookings') return null;
  if (item.type === 'reschedule' || item.entityType === 'private_proposal') return { pathname: '/(staff)/bookings' as const, params: { section: 'replacements' } };
  return item.entityId && /^[A-Za-z0-9_-]{1,160}$/.test(item.entityId) ? { pathname: '/(staff)/sessions/[id]' as const, params: { id: item.entityId } } : '/(staff)/bookings' as const;
 }
 if (role !== 'member') return null;
 const to = notificationDestination(item); if (!to) return null;
 if (to.screen === 'booking') { const courses = await api.getPrivateCourseBookings(); return memberBookingHref({ id: to.id, kind: courses.some(b => b.id === to.id) ? 'private_course' : 'court' }); }
 if (to.screen === 'requests') return { pathname: '/(member)/bookings' as const, params: { section: 'requests' } };
 if (to.screen === 'payments') return { pathname: '/(member)/payments' as const, ...(to.id ? { params: { receiptId: to.id } } : {}) };
 return to.screen === 'packages' ? '/(member)/membership' as const : to.screen === 'attendance' ? '/(member)/attendance' as const : to.screen === 'courses' ? '/(member)/courses' as const : '/(member)/bookings' as const;
}
