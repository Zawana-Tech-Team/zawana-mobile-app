/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAuthApi } from '../src/auth/api.ts';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
test('native confirmation sends explicit intent to the shared API and validates the saved receipt', async () => {
  let calls = 0;
  const api = createAuthApi({ baseUrl: 'https://api.example.test/api', getIdToken: async () => 'test-session', fetchImpl: async (url, options) => {
    calls++; assert.equal(url, 'https://api.example.test/api/payments/confirm'); assert.equal(options?.method, 'POST');
    assert.deepEqual(JSON.parse(String(options?.body)), { resourceType: 'booking', resourceId: 'booking-1', confirmed: true, method: 'Manual (simulated)' });
    return json({ transaction: { id: 'receipt-1', status: 'paid', item: 'Court rental', date: '2026-12-03', createdAt: '2026-12-03T00:00:00.000Z', finalAmount: 20000, paymentMethod: 'Manual (simulated)', confirmationMode: 'simulated', resourceType: 'booking', resourceId: 'booking-1' }, message: 'Simulated payment confirmed.' });
  } });
  assert.deepEqual(await api.confirmBookingPayment('booking-1'), { transaction: { id: 'receipt-1', status: 'paid', item: 'Court rental', date: '2026-12-03', createdAt: '2026-12-03T00:00:00.000Z', finalAmount: 20000, paymentMethod: 'Manual (simulated)', confirmationMode: 'simulated', resourceType: 'booking', resourceId: 'booking-1' } });
  assert.equal(calls, 1);
});
test('native confirmation rejects pending receipts and backend failure instead of reporting paid', async () => {
  for (const response of [() => json({ transaction: { id: 'receipt-1', status: 'pending' } }), () => json({ message: 'Payment was not confirmed.' }, 503)]) {
    const api = createAuthApi({ baseUrl: 'https://api.example.test/api', getIdToken: async () => 'test-session', fetchImpl: async () => response() });
    await assert.rejects(api.confirmBookingPayment('booking-1'));
  }
});
