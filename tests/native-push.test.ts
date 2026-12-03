import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAuthApi } from '../src/auth/api.ts';
import { pushEnvelope, PushDeduplication } from '../src/notifications/push-types.ts';
import { translateText } from '../src/localization/translate.ts';
const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status, headers: { 'Content-Type': 'application/json' } });
const create = (fetchImpl: typeof fetch) => createAuthApi({ baseUrl: 'https://api.example.test/api', getIdToken: async () => 'session-token', fetchImpl });
test('native registration sends the app token and installation capability under the current session', async () => {
 const input = { id: '41c188d5-b362-4df6-9ab3-bd97032df0d6', binding: 'bbc188d5-b362-4df6-9ab3-bd97032df0d6', secret: 'a'.repeat(64), projectId: 'ccc188d5-b362-4df6-9ab3-bd97032df0d6', token: 'ExpoPushToken[native_device_token]', platform: 'android' as const, sound: false };
 const api = create(async (url, options) => { assert.equal(url, 'https://api.example.test/api/notifications/native/devices'); assert.equal(new Headers(options?.headers).get('Authorization'), 'Bearer session-token'); assert.deepEqual(JSON.parse(String(options?.body)), input); return json({ id: input.id, enabled: true }); });
 await api.registerNativePush(input);
});
test('revocation can use the saved installation capability after sign-out removes application credentials', async () => {
 const proof = { id: 'installation', secret: 'a'.repeat(64), binding: 'binding' };
 const api = create(async (url, options) => { assert.equal(url, 'https://api.example.test/api/notifications/native/devices'); assert.equal(options?.method, 'DELETE'); assert.equal(new Headers(options?.headers).has('Authorization'), false); assert.deepEqual(JSON.parse(String(options?.body)), proof); return json({ enabled: false }); });
 await api.revokeNativePush(proof);
});
test('malformed and wrong-account pushes cannot be displayed; duplicate deliveries are suppressed', () => {
 const dedupe = new PushDeduplication(), value = { notificationId: 'notice', userId: 'member' };
 assert.equal(pushEnvelope({ url: 'https://evil.example' }), null);
 assert.equal(pushEnvelope({ ...value, notificationId: '../admin' }), null);
 assert.equal(dedupe.accept(value, 'other', true), false);
 assert.equal(dedupe.accept(value, 'member', false), false);
 assert.equal(dedupe.accept(value, 'member', true), true);
 assert.equal(dedupe.accept(value, 'member', true), false);
 assert.equal(dedupe.accept({ ...value, notificationId: 'second' }, null, true), false);
});
test('opening a push resolves its notification through the owned authenticated endpoint', async () => {
 const value = { id: 'notice', title: 'Session update', body: 'Private details', read: false, activeInInbox: true, createdAt: new Date().toISOString(), type: 'booking', entityId: 'booking', link: '/bookings' };
 const api = create(async (url, options) => { assert.equal(url, 'https://api.example.test/api/notifications/native/inbox/notice'); assert.equal(new Headers(options?.headers).get('Authorization'), 'Bearer session-token'); return json(value); });
 assert.equal((await api.getNativePushNotification('notice')).id, 'notice');
});
test('Myanmar translation covers monetary consent, renewal arithmetic and account names without inventing server facts', () => {
 assert.equal(translateText('Home', 'en'), 'Home');
 assert.notEqual(translateText('Enable notifications', 'my'), 'Enable notifications');
 assert(translateText('Hello, Alice.', 'my').includes('Alice'));
 const lower = translateText('Your replacement costs 5,000 MMK less. This difference will not be refunded. Do you wish to continue?', 'my');
 assert(lower.includes('5,000 MMK')); assert(lower.includes('ပြန်အမ်းမည်မဟုတ်'));
 assert(translateText('5 remaining + 10 new = 15 sessions', 'my').includes('15'));
 assert.equal(translateText('unknown server reference 123', 'my'), 'unknown server reference 123');
});

test('standalone local acceptance permits only explicitly enabled loopback port 8000; release defaults stay HTTPS-only', async () => {
 const before = process.env.NODE_ENV; process.env.NODE_ENV = 'production';
 try {
  const options = { getIdToken: async () => 'session', fetchImpl: async () => json({ configured: false, projectId: null }) };
  await createAuthApi({ ...options, baseUrl: 'http://10.0.2.2:8000/api', allowLocalInsecure: true }).getNativePushConfig();
  for (const baseUrl of ['http://example.com:8000/api','http://10.0.2.2:8001/api']) await assert.rejects(createAuthApi({ ...options, baseUrl, allowLocalInsecure: true }).getNativePushConfig());
  await assert.rejects(createAuthApi({ ...options, baseUrl: 'http://10.0.2.2:8000/api' }).getNativePushConfig());
 } finally { if (before === undefined) Reflect.deleteProperty(process.env, 'NODE_ENV'); else process.env.NODE_ENV = before; }
});

test('Myanmar accessibility counts preserve numbers and explain the state', () => {
 assert.equal(translateText('3 pending actions', 'my'), 'ဆောင်ရွက်ရန်ကျန် 3 ခု');
 assert.equal(translateText('5 of 15 sessions remaining', 'my'), 'စုစုပေါင်း 15 ကြိမ်မှ 5 ကြိမ်ကျန်ပါသည်');
 assert.notEqual(translateText('Payment records', 'my'), 'Payment records');
});
