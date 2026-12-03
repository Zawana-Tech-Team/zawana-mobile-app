import { configuredApiUrl } from '../src/auth/api-url.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAuthApi } from '../src/auth/api.ts';
import { AuthError } from '../src/auth/errors.ts';
import { dashboardEnrollments, eligibleEnrollments, renewalQuote } from '../src/membership/domain.ts';
import { bookingRequests, requestActionable, requestGroups, replacementQuote, privateReplacements } from '../src/activity/domain.ts';
import { notificationPage } from '../src/coach/domain.ts';
import { notificationDestination } from '../src/notifications/presentation.ts';
import type { DashboardEnrollment } from '../src/auth/types.ts';
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
const create = (fetchImpl: typeof fetch) => createAuthApi({ baseUrl: 'https://api.example.test/api', getIdToken: async () => 'application-token', fetchImpl });
const quote = { sourceId: 'source', packageId: 'package', packageName: 'Social', categoryCode: 'SOCIAL', price: 15000, carriedSessions: 5, newSessions: 10, totalSessions: 15, startDate: '2026-12-01', expiryDate: '2026-12-30', revision: 'server-revision' };
const notice = { id: 'request', bookingId: 'booking', kind: 'court', status: 'PENDING_CUSTOMER', reason: 'Maintenance', batchId: 'batch', activeKey: 'booking', privateProposalId: null, oldSchedule: { date: '2026-12-15', time: '9:00 AM - 10:00 AM' }, booking: { title: 'Court A', code: 'B1' }, updatedAt: '2026-12-01T00:00:00Z' };
test('renewal decodes only a consistent server calculation', () => {
 assert.equal(renewalQuote(quote).totalSessions, 15);
 for (const invalid of [{ ...quote, totalSessions: 14 }, { ...quote, carriedSessions: -1 }, { ...quote, price: NaN }, { ...quote, revision: null }]) assert.throws(() => renewalQuote(invalid), AuthError);
});
test('only currently valid active packages with remaining sessions are listed', () => {
 const active = { id: 'valid', status: 'active', startDate: '2026-12-01', expiryDate: '2026-12-30', sessionsRemaining: 2 } as DashboardEnrollment;
 const rows = [active, { ...active, id: 'inactive', status: 'inactive' }, { ...active, id: 'expired', expiryDate: '2026-11-30' }, { ...active, id: 'future', startDate: '2026-12-02' }, { ...active, id: 'empty', sessionsRemaining: 0 }];
 assert.deepEqual(eligibleEnrollments(rows, '2026-12-01').map(e => e.id), ['valid']);
});
test('renewal quote and confirmation preserve the revision and retry key', async () => {
 const key = '41c188d5-b362-4df6-9ab3-bd97032df0d6'; let calls = 0;
 const api = create(async (url, options) => {
  assert.equal(new Headers(options?.headers).get('Authorization'), 'Bearer application-token');
  if (++calls === 1) { assert.equal(url, 'https://api.example.test/api/member/badminton-enrollments/source/renewal'); return json(quote); }
  assert.equal(url, 'https://api.example.test/api/member/badminton-enrollments/source/renew');
  assert.deepEqual(JSON.parse(String(options?.body)), { revision: quote.revision, requestKey: key, confirmed: true });
  return json({ id: 'renewal', status: 'active' });
 });
 await api.getRenewalQuote('source'); await api.renewPackage('source', quote.revision, key);
});
test('a concurrent check-in returns an actionable conflict and never replays renewal automatically', async () => {
 let calls = 0; const api = create(async () => { calls++; return json({ message: 'Your balance or package price changed. Review the renewal again.' }, 409); });
 await assert.rejects(api.renewPackage('source', 'stale', 'key'), (e: unknown) => e instanceof AuthError && e.code === 'bookingConflict' && e.message.includes('balance'));
 assert.equal(calls, 1);
});
test('grouped requests stay independently actionable and completed outcomes stay in history', () => {
 const rows = bookingRequests([notice, { ...notice, id: 'second', bookingId: 'other' }, { ...notice, id: 'done', status: 'COMPLETED', activeKey: null }, { ...notice, id: 'coach', status: 'CUSTOMER_SELECTING', privateProposalId: 'proposal' }]);
 assert.equal(requestGroups(rows.filter(requestActionable))[0].length, 2);
 assert.deepEqual(rows.filter(requestActionable).map(r => r.id), ['request', 'second']);
 assert.throws(() => bookingRequests([{ ...notice, oldSchedule: null }]), AuthError);
});
test('replacement financial differences preserve null, zero, negative and positive server values', () => {
 for (const difference of [null, 0, -5000, 5000]) assert.equal(replacementQuote({ revision: 'r', newPrice: 10000, paidAmount: 15000, priceDifference: difference, courtName: 'Court A' }).priceDifference, difference);
 assert.throws(() => replacementQuote({ revision: 'r', newPrice: -1, paidAmount: 1, priceDifference: 0, courtName: 'A' }), AuthError);
});
test('replacement confirmation sends explicit acknowledgement and simulated-payment consent', async () => {
 const input = { target: { courtId: 'court', date: '2026-12-20', time: '9:00 AM - 10:00 AM' }, revision: 'r', acknowledged: true, paymentConfirmed: false };
 const api = create(async (url, options) => { assert.equal(url, 'https://api.example.test/api/rescheduling/requests/request/confirm'); assert.deepEqual(JSON.parse(String(options?.body)), input); return json({ id: 'request', status: 'COMPLETED' }); });
 assert.equal((await api.confirmReplacement('request', input)).status, 'COMPLETED');
});
test('coach replacement decisions preserve required reasons and do not retry ambiguous failures', async () => {
 let calls = 0; const api = create(async (url, options) => { calls++; assert.equal(url, 'https://api.example.test/api/rescheduling/private/proposals/proposal/decision'); assert.deepEqual(JSON.parse(String(options?.body)), { decision: 'reject', reason: 'I am unavailable then' }); throw new TypeError('offline'); });
 await assert.rejects(api.decideReplacement('proposal', 'reject', 'I am unavailable then'), (e: unknown) => e instanceof AuthError && e.code === 'network'); assert.equal(calls, 1);
 assert.throws(() => privateReplacements([{ id: 'proposal' }]), AuthError);
});
test('notification pagination accepts the current actionAvailable contract without deriving pending work from read state', async () => {
 const row = { id: 'n', title: 'Update', body: 'Message', read: false, actionAvailable: false, createdAt: '2026-12-01T00:00:00Z', type: 'reschedule', entityType: 'private_proposal', entityId: 'proposal', link: '/bookings' };
 const response = { data: [row], pagination: { page: 2, totalPages: 3 }, unreadCount: 24 };
 const parsed = notificationPage(response); assert.equal(parsed.unreadCount, 24); assert.equal(parsed.data[0].activeInInbox, false);
 const api = create(async url => { assert.equal(url, 'https://api.example.test/api/notifications?page=2&limit=20'); return json(response); });
 assert.equal((await api.getNotificationsPage(2)).pagination.totalPages, 3);
 assert.deepEqual(notificationDestination(row), { screen: 'requests' });
 assert.throws(() => notificationPage({ ...response, unreadCount: -1 }), AuthError);
});
test('service outages on new workflows remain service-unavailable rather than invalid credentials', async () => {
 const api = create(async () => json({ message: 'private database details' }, 503));
 await assert.rejects(api.getBookingRequests(), (e: unknown) => e instanceof AuthError && e.code === 'unavailable' && !e.message.includes('database'));
});

test('package activation retains its operation through a lost response and submits explicit simulated-payment confirmation', async () => {
 const { activatePackage } = await import('../src/membership/purchase.ts');
 const data = new Map<string, string>(), keys: string[] = [], key = '41c188d5-b362-4df6-9ab3-bd97032df0d6';
 const storage = { getItem: async (k: string) => data.get(k) ?? null, setItem: async (k: string, v: string) => { data.set(k, v); }, removeItem: async (k: string) => { data.delete(k); } };
 const api = create(async (url, options) => { assert.equal(url, 'https://api.example.test/api/member/badminton-packages/package/purchase'); const body = JSON.parse(String(options?.body)); assert.equal(body.confirmed, true); keys.push(body.requestKey); if (keys.length === 1) throw new TypeError('lost response'); return json({ purchase: { packageId: 'package' }, enrollment: { packageId: 'package' } }); });
 await assert.rejects(activatePackage(api, storage, 'member', 'package', () => key));
 assert.equal(data.size, 1);
 await activatePackage(api, storage, 'member', 'package', () => { throw new Error('Must reuse pending operation'); });
 assert.deepEqual(keys, [key, key]); assert.equal(data.size, 0);
});

const transaction = { id: 'receipt-1', item: 'Private training', date: '2026-12-01', createdAt: '2026-12-01T10:00:00Z', status: 'paid', finalAmount: 20000, paymentMethod: 'Manual (simulated)', confirmationMode: 'SIMULATED', resourceType: 'booking', resourceId: 'booking-a' };
test('private-course payment uses explicit simulated confirmation and the server transaction receipt', async () => {
 const api = create(async (url, options) => { assert.equal(url, 'https://api.example.test/api/member/private-courses/booking-a/pay'); assert.deepEqual(JSON.parse(String(options?.body)), { confirmed: true }); return json({ transaction }); });
 assert.equal((await api.payPrivateCourse('booking-a')).transaction.confirmationMode, 'SIMULATED');
});
test('member payment history uses paginated ledger data and receipt links retain transaction identity', async () => {
 const api = create(async (url) => { const request = new URL(String(url)); assert.equal(request.pathname, '/api/transactions'); assert.equal(request.searchParams.get('business'), 'Badminton'); assert.equal(request.searchParams.get('category'), 'Private Course'); assert.equal(request.searchParams.get('ledger'), 'payments'); assert.equal(request.searchParams.get('page'), '2'); return json({ data: [transaction], pagination: { page: 2, totalPages: 3, total: 50 } }); });
 assert.equal((await api.getMemberPayments(2, 'Private Course')).data[0].id, transaction.id);
 assert.deepEqual(notificationDestination({ link: '/payments', type: 'payment', entityType: 'transaction', entityId: transaction.id }), { screen: 'payments', id: transaction.id });
});
test('receipt authorization failures do not become success or trigger a second request', async () => {
 let calls = 0; const api = create(async () => { calls++; return json({ message: 'Not allowed.' }, 403); });
 await assert.rejects(api.getPaymentReceipt('someone-elses-receipt'), (e: unknown) => e instanceof AuthError && e.code === 'forbidden'); assert.equal(calls, 1);
});

test('replacement consent is bound to the reviewed quote and cannot survive a changed price revision', async () => {
 const { replacementConsent } = await import('../src/activity/domain.ts');
 const q = { revision: 'fresh', newPrice: 15000, paidAmount: 20000, priceDifference: -5000, courtName: 'Court A' };
 assert.equal(replacementConsent(q, '', ''), false);
 assert.equal(replacementConsent(q, 'fresh', ''), true);
 assert.equal(replacementConsent(q, 'stale', ''), false);
 assert.equal(replacementConsent({ ...q, priceDifference: 5000 }, '', ''), false);
 assert.equal(replacementConsent({ ...q, priceDifference: 5000 }, '', 'fresh'), true);
 assert.equal(replacementConsent({ ...q, priceDifference: 5000 }, '', 'stale'), false);
 assert.equal(replacementConsent({ ...q, priceDifference: 0 }, '', ''), true);
 assert.equal(replacementConsent(null, 'fresh', 'fresh'), false);
});

test('native links allow known destinations only and preserve role boundaries for deferred routing', async () => {
 const { deepLinkDestination } = await import('../src/navigation/deep-links.ts');
 assert.deepEqual(deepLinkDestination('zawana://bookings/booking-a'), { role: 'member', href: { pathname: '/(member)/bookings/[id]', params: { id: 'booking-a' } } });
 assert.deepEqual(deepLinkDestination('zawanamobileapp:///coach/bookings?proposal=proposal-a'), { role: 'coach', href: { pathname: '/(staff)/bookings', params: { section: 'replacements' } } });
 assert.deepEqual(deepLinkDestination('https://thezawana.com/payments?receiptId=receipt-a'), { role: 'member', href: { pathname: '/(member)/payments', params: { receiptId: 'receipt-a' } } });
 for (const raw of ['https://evil.example/bookings/a', 'javascript:alert(1)', 'zawana://admin/users', 'zawana://bookings/%2Fadmin', 'https://user:pass@thezawana.com/bookings/a', 'https://thezawana.com:444/bookings/a']) assert.equal(deepLinkDestination(raw), null);
});

test('all active dashboard memberships survive the primary-enrollment fallback without duplicates', () => {
 const first = { id: 'social', status: 'active', startDate: '2026-12-01', expiryDate: '2026-12-30', sessionsRemaining: 2 } as DashboardEnrollment;
 const second = { ...first, id: 'training', sessionsRemaining: 8 };
 const inactive = { ...first, id: 'old', status: 'inactive' };
 const rows = dashboardEnrollments({ enrollment: first, enrollmentHistory: [first, second, inactive] });
 assert.deepEqual(eligibleEnrollments(rows, '2026-12-02').map(e => e.id), ['social', 'training']);
 assert.deepEqual(dashboardEnrollments({ enrollment: first, enrollmentHistory: [] }), [first]);
 assert.deepEqual(dashboardEnrollments(null), []);
});

test('web and Android select the configured host routes to the same development backend', () => {
 assert.equal(configuredApiUrl('web', 'http://localhost:8000', 'http://10.0.2.2:8000'), 'http://localhost:8000');
 assert.equal(configuredApiUrl('android', 'http://localhost:8000', 'http://10.0.2.2:8000'), 'http://10.0.2.2:8000');
 assert.equal(configuredApiUrl('ios', 'http://localhost:8000', 'http://10.0.2.2:8000'), 'http://localhost:8000');
 assert.equal(configuredApiUrl('android', 'https://thezawana.com/api', 'http://10.0.2.2:8000'), 'https://thezawana.com/api');
 assert.equal(configuredApiUrl('android', 'http://localhost:8000', ''), 'http://localhost:8000');
});
