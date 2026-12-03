import assert from 'node:assert/strict';
import { test } from 'node:test';
import { memberBookingHref, usesInlineBookingPayment } from '../src/booking/member-navigation.ts';

test('unpaid court and private-course Home cards retain dedicated details navigation', () => {
 for (const kind of ['court', 'private_course']) {
  const booking = { id: 'booking-1', kind, paymentStatus: 'pending', status: 'AWAITING_PAYMENT' };
  assert.equal(usesInlineBookingPayment(booking), false);
  assert.deepEqual(memberBookingHref(booking), kind === 'court' ? { pathname: '/(member)/bookings/[id]', params: { id: booking.id } } : { pathname: '/(member)/courses', params: { id: booking.id } });
 }
});
test('legacy service payment review remains available only for an eligible unpaid booking', () => {
 const booking = { kind: 'legacy_service', paymentStatus: 'pending', status: 'CONFIRMED' };
 assert.equal(usesInlineBookingPayment(booking), true);
 assert.equal(usesInlineBookingPayment({ ...booking, paymentStatus: 'paid' }), false);
 assert.equal(usesInlineBookingPayment({ ...booking, status: 'CANCELLED' }), false);
});
