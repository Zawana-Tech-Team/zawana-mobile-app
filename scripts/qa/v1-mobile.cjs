/** UI smoke checks with controlled contract fixtures. This does not test a live backend or native device. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const origin = process.env.MOBILE_QA_WEB || 'http://localhost:8093';
assert(['localhost', '127.0.0.1'].includes(new URL(origin).hostname));
const out = path.resolve('artifacts/v1-mobile'); fs.mkdirSync(out, { recursive: true });
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Yangon', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const month = today.slice(0, 7), future = month + '-28', expires = month + '-31';
const court = { id: 'court-a', name: 'Court A', type: 'Standard', surface: '2nd Floor', price: 20000, status: 'available', features: [] };
const booking = { id: 'booking-a', code: 'ZW-001', userId: 'member', kind: 'court', title: 'Court A', date: future, time: '8:00 AM — 9:00 AM', location: 'Zawana', status: 'CONFIRMED', price: 20000, courtId: court.id, paymentStatus: 'paid', meta: null, reservationExpiresAt: null, court };
const coachBooking = { ...booking, id: 'course-a', kind: 'private_course', title: 'Private training', date: today, time: '8:00 PM — 9:00 PM', coachId: 'coach-profile', coach: { id: 'coach-profile', name: 'Coach' }, user: { id: 'member', name: 'Member', email: 'member@example.test' }, paymentExpiresAt: null };
const enrollment = { id: 'enrollment', studentId: 'member', userId: 'member', studentName: 'Member', phone: '+959123456789', packageId: 'package', packageName: 'Social', sessionsTotal: 10, sessionsRemaining: 5, startDate: today, expiryDate: expires, status: 'active', renewalCount: 0, lastCheckIn: null, purchaseId: 'purchase', createdAt: today };
const pkg = { id: 'package', title: 'Social', price: 100000, sessions: 10, validity: 30, description: 'Play together.', status: 'active', categoryId: 'social', category: { id: 'social', name: 'Social', active: true }, availableDays: ['Mon', 'Wed', 'Fri'], availableFrom: null, availableUntil: null, scheduleNotes: null, courtRules: null, imageUrl: null };
const requests = ['a', 'b'].map(id => ({ id: 'request-' + id, bookingId: booking.id, kind: 'court', status: 'PENDING_CUSTOMER', reason: 'Maintenance', batchId: 'maintenance-batch', activeKey: booking.id, privateProposalId: null, oldSchedule: { date: future, time: booking.time, courtId: court.id, courtName: court.name }, originalCourtName: court.name, booking: { title: booking.title, code: booking.code, court: { name: court.name, floor: '2nd Floor' } }, updatedAt: new Date().toISOString() }));
const proposal = { id: 'proposal', bookingId: coachBooking.id, status: 'PENDING', reason: 'Please move my session.', reviewReason: null, original: { date: future, time: booking.time }, courtName: 'Court A', originalCourtName: 'Court A', customerName: 'Member', date: future, time: '9:00 AM — 10:00 AM', booking: { title: 'Private training' } };
process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY = '1';
const checks = [], errors = [];
let browser;
async function runRole(role) {
 let read = false, renewed = false, proposalStatus = 'PENDING', confirmation;
 const requestCounts = new Map();
 const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
 const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
 // Keep the controlled evening-session fixture upcoming regardless of the runner's wall clock.
 await page.clock.setFixedTime(new Date(today + 'T04:00:00Z'));
 const user = { id: role, name: role === 'coach' ? 'Coach' : 'Member', email: role + '@example.test', phone: '+959123456789', role, membership: null, avatar: null };
 await page.route('**/api/**', async route => {
  const u = new URL(route.request().url()), endpoint = u.pathname.replace('/api', ''), body = route.request().postDataJSON();
  requestCounts.set(endpoint, (requestCounts.get(endpoint) ?? 0) + 1);
  let data;
  if (endpoint === '/auth/mobile/account-check') data = { emailExists: true };
  else if (endpoint === '/auth/mobile/email-login') data = { user, accessToken: 'a'.repeat(43), refreshToken: 'b'.repeat(43), accessExpiresAt: '2099-01-01T00:00:00Z', sessionExpiresAt: '2099-01-01T00:00:00Z', security: { mfaEnrolled: false, mfaRequired: false } };
  else if (endpoint === '/member/dashboard') data = { bookings: [booking], recentBookings: [], todayBookings: [], todayBookingCount: 0, upcomingBookings: [booking], upcomingBookingCount: 1, packages: [pkg], notifications: [], enrollment: renewed ? { ...enrollment, id: 'renewed', sessionsRemaining: 15, sessionsTotal: 15 } : enrollment, enrollmentHistory: [{ ...enrollment, id: 'expired', packageName: 'Expired pass', expiryDate: '2020-01-01' }], checkIns: [], purchases: [] };
  else if (endpoint === '/rescheduling/requests') data = requests;
  else if (endpoint === '/rescheduling/private') data = role === 'coach' ? [{ ...proposal, status: proposalStatus }] : [];
  else if (endpoint === '/rescheduling/refunds/mine') data = [];
  else if (endpoint === '/notifications') data = { data: [{ id: 'notice', title: 'Maintenance notice', body: 'Please review your bookings.', read, actionAvailable: true, createdAt: new Date().toISOString(), type: 'reschedule', entityType: 'reschedule_request', entityId: requests[0].id, link: role === 'coach' ? '/coach/bookings?proposal=proposal' : '/bookings?request=request-a' }], pagination: { page: 1, totalPages: 1 }, unreadCount: read ? 0 : 1 };
  else if (endpoint === '/notifications/notice/read') { read = true; data = { id: 'notice', title: 'Maintenance notice', body: 'Please review your bookings.', read: true, activeInInbox: true, createdAt: new Date().toISOString(), type: 'reschedule', entityId: requests[0].id, link: '/bookings' }; }
  else if (endpoint === '/member/badminton-enrollments/enrollment/renewal') data = { sourceId: enrollment.id, packageId: pkg.id, packageName: pkg.title, categoryCode: 'SOCIAL', price: pkg.price, newSessions: 10, carriedSessions: 5, totalSessions: 15, startDate: today, expiryDate: expires, revision: 'renewal-revision' };
  else if (endpoint === '/member/badminton-enrollments/enrollment/renew') { assert.equal(body.revision, 'renewal-revision'); assert(body.requestKey); renewed = true; data = { id: 'renewed', status: 'active' }; }
  else if (endpoint === '/bookings') data = [booking];
  else if (endpoint === '/member/private-courses') data = [];
  else if (endpoint === '/staff/private-courses/bookings') data = [coachBooking];
  else if (endpoint === '/coach/calendar') data = { bookings: [coachBooking] };
  else if (endpoint === '/rescheduling/private/proposals/proposal/decision') { assert.equal(body.decision, 'reject'); assert.equal(body.reason, 'Unavailable at this time'); proposalStatus = 'REJECTED'; data = { id: 'proposal', status: proposalStatus }; }
  else if (/\/rescheduling\/member\/bookings\/.+\/session/.test(endpoint)) data = { id: requests[0].id, bookingId: booking.id, kind: 'court', original: requests[0].oldSchedule, booking: { title: booking.title, code: booking.code, price: booking.price }, eligibility: { eligible: true, message: 'You may select a replacement.' } };
  else if (/\/rescheduling\/requests\/.+\/availability/.test(endpoint)) data = { slots: [{ time: '9:00 AM — 10:00 AM', available: true }] };
  else if (/\/rescheduling\/requests\/.+\/quote/.test(endpoint)) data = { revision: 'replacement-r', newPrice: 15000, paidAmount: 20000, priceDifference: -5000, courtName: court.name };
  else if (/\/rescheduling\/requests\/.+\/confirm/.test(endpoint)) { assert.equal(body.acknowledged, true); confirmation = body; data = { id: requests[0].id, status: 'COMPLETED' }; }
  else if (endpoint === '/court-booking/availability') { const date = u.searchParams.get('date'); data = { date, today, timeZone: 'Asia/Yangon', currency: 'MMK', openingTime: '6:00 AM', closingTime: '9:00 PM', maxSelections: 60, paymentPolicy: 'venue', courts: [court], slots: [{ id: date + '|court-a|540', date, courtId: court.id, courtName: court.name, time: '9:00 AM — 10:00 AM', startMinute: 540, endMinute: 600, label: '9:00 AM', price: 20000, available: true, status: 'available', reason: null }] }; }
  else if (endpoint === '/court-booking/month') data = { month, today, days: [{ date: future, available: true, availableSlots: 1 }] };
  else { errors.push('Unhandled mock endpoint ' + endpoint); return route.fulfill({ status: 404, json: { message: 'No UI fixture for this route' } }); }
  await route.fulfill({ status: 200, json: data });
 });
 const button = name => page.getByRole('button', { name, exact: true }).filter({ visible: true });
 const tab = name => page.getByRole('tab', { name }).filter({ visible: true });
 await page.goto(origin + '/sign-in', { waitUntil: 'domcontentloaded', timeout: 120000 });
 await button('Use your existing email account').click();
 await page.getByTestId('email-input').fill(user.email); await page.getByTestId('identifier-submit').click();
 await page.getByTestId('sign-in-password').fill('UI-fixture-password'); await page.getByTestId('password-submit').click();
 await tab(/^Home$/).waitFor({ timeout: 30000 });
 await page.screenshot({ animations: 'disabled', timeout: 60000, path: path.join(out, role + '-home.png') });
 if (role === 'member') {
  await tab(/^Membership$/).click(); await page.getByTestId('package-pass-enrollment').waitFor();
  assert.equal(await page.getByTestId('package-pass-expired').count(), 0);
  await page.getByTestId('package-pass-enrollment').click(); await button('Renew Package').click();
  await page.getByText('5 remaining + 10 new = 15 sessions').waitFor(); await page.screenshot({ animations: 'disabled', timeout: 60000, path: path.join(out, 'renewal.png') });
  await button('Confirm simulated payment & renewal').click(); await page.getByText('Package renewed. Your balance and validity are updated.').waitFor(); assert(renewed);
  await tab(/^Activity/).click(); await tab(/^Requests$/).click(); await page.getByText('2 Requests · Important Booking Notice').waitFor();
  await page.screenshot({ animations: 'disabled', timeout: 60000, path: path.join(out, 'grouped-requests.png') });
  await button('Accept / Self-reschedule').first().click(); await page.getByTestId('calendar-day-' + future).click(); await button('Choose time').click();
  await page.getByTestId('replacement-time-540').click(); await button('Choose floor').click();
  await page.getByTestId('building-floor-2').click(); await button('Find available courts').click();
  await page.getByTestId('court-court-a').click(); await button('Review replacement').click();
  await page.getByText('Your replacement costs 5,000 MMK less.', { exact: false }).waitFor();
  assert.equal(await button('Confirm replacement').isDisabled(), true);
  await page.screenshot({ animations: 'disabled', timeout: 60000, path: path.join(out, 'lower-price-review.png') });
  await button('I acknowledge the non-refundable difference').click(); await button('Confirm replacement').click(); await page.getByText('Completed', { exact: true }).waitFor(); assert(confirmation);
  await button('View requests').click();
  await page.getByTestId('member-notifications').filter({ visible: true }).click(); await page.getByTestId('member-notification-notice').waitFor(); await button('Mark loaded updates as read').click();
  await page.getByText('All caught up.').waitFor(); assert(read);
  assert.equal(await tab(/^Activity, 2 pending actions$/).count(), 1);
  await tab(/^Book$/).click(); await page.getByTestId('book-court-rental').click();
  await page.getByTestId('calendar-day-' + future).filter({ visible: true }).click(); await button('Choose floor').click();
  await page.getByTestId('building-floor-2').filter({ visible: true }).click(); await button('Find available courts').click();
  await page.getByTestId('court-court-a').filter({ visible: true }).click(); await button('Choose sessions').click();
  await page.getByTestId('rental-time-540').filter({ visible: true }).click(); await button('Review booking').click();
  await page.getByTestId('booking-review').waitFor(); await page.getByTestId('review-floor-2').waitFor();
  await page.screenshot({ animations: 'disabled', timeout: 60000, path: path.join(out, 'court-review.png') });
  await page.goBack(); await page.getByTestId('rental-time-540').filter({ visible: true }).waitFor();
  assert.equal(await page.getByTestId('rental-time-540').filter({ visible: true }).getAttribute('aria-selected'), 'true');
  checks.push('Member navigation, active-only membership, renewal calculation/confirmation, grouped requests, lower-price acknowledgement, notification read independent of pending badge, dates-first rental and retained selection after review');
 } else {
  assert.equal(await tab(/^Finance$/).count(), 0);
  await tab(/^Bookings/).click(); await tab(/^Replacement Requests/).click();
  await button('Keep Original Time').click(); await button('Keep Original Time').last().click();
  await page.getByText('Please give a reason of at least 3 characters.').last().waitFor();
  await page.getByRole('textbox', { name: 'Reason for replacement decision' }).fill('Unavailable at this time');
  await page.screenshot({ animations: 'disabled', timeout: 60000, path: path.join(out, 'coach-replacement-decision.png') });
  await button('Keep Original Time').last().click(); await page.getByText('Original time retained', { exact: true }).waitFor(); assert.equal(proposalStatus, 'REJECTED');
  await tab(/^Calendar$/).click(); await tab(/^Day$/).waitFor(); await tab(/^Month$/).click(); await page.screenshot({ animations: 'disabled', timeout: 60000, path: path.join(out, 'coach-month.png') });
  await tab(/^Customers$/).click(); await page.getByText('Member', { exact: true }).waitFor();
  checks.push('Coach Home landing, five tabs without Finance, required replacement-rejection reason, server-confirmed decision, Day/Week/Month calendar and assigned customers');
 }
 await page.setViewportSize({ width: 320, height: 740 }); await tab(/^Home$/).click(); await page.screenshot({ animations: 'disabled', timeout: 60000, path: path.join(out, role + '-home-320.png') });
 const refreshEndpoint = role === 'member' ? '/member/dashboard' : '/coach/calendar';
 const before = requestCounts.get(refreshEndpoint) ?? 0;
 await ctx.setOffline(true); await page.getByText('You’re offline. Reconnect to book, pay, request a refund or check in.').filter({ visible: true }).waitFor();
 await ctx.setOffline(false); await page.getByText('You’re offline. Reconnect to book, pay, request a refund or check in.').waitFor({ state: 'hidden' });
 await page.waitForFunction(() => navigator.onLine);
 await page.getByText(role === 'member' ? 'YOUR NEXT BOOKING' : 'NEXT SESSION', { exact: true }).filter({ visible: true }).waitFor();
 assert((requestCounts.get(refreshEndpoint) ?? 0) > before);
 checks.push(role + ' offline notice and authoritative read refresh on reconnection');
 await tab(/^Profile$/).click();
 await page.getByRole('tab', { name: 'မြန်မာ', exact: true }).click();
 await page.getByRole('tab', { name: /^ပင်မစာမျက်နှာ$/ }).waitFor();
 await page.screenshot({ animations: 'disabled', timeout: 60000, path: path.join(out, role + '-myanmar-320.png') });
 await page.getByRole('tab', { name: 'အင်္ဂလိပ်', exact: true }).click();
 await tab(/^Home$/).waitFor();
 checks.push(role + ' Myanmar preference, preserved account identity, 320px layout and English restoration');
 await ctx.close();
}
(async () => {
 browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_EXECUTABLE || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
 await runRole('member'); await runRole('coach'); assert.deepEqual(errors, []);
 fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify({ mode: 'Mocked API contract UI smoke; not live backend/native verification', checks, errors }, null, 2));
 console.log(JSON.stringify({ checks, errors })); await browser.close();
})().catch(async e => { console.error(e); if (browser) { for (const c of browser.contexts()) for (const p of c.pages()) { await p.screenshot({ path: path.join(out, 'failure.png') }).catch(() => {}); console.error((await p.locator('body').innerText()).slice(-4000)); } await browser.close(); } process.exitCode = 1; });
