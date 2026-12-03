import test from 'node:test';
import assert from 'node:assert/strict';
import { ApplicationRuntime } from '../src/auth/application-runtime.ts';

test('bootstrap and API refresh share a single rotation until persistence finishes', async () => {
 const runtime = new ApplicationRuntime();
 let release!: () => void, calls = 0;
 const held = new Promise<void>(resolve => { release = resolve; });
 const rotate = async () => { calls++; await held; runtime.set('refreshToken', 'rotated'); };
 const bootstrap = runtime.runRefresh(rotate), api = runtime.runRefresh(rotate);
 assert.equal(bootstrap, api); await Promise.resolve(); assert.equal(calls, 1);
 release(); await Promise.all([bootstrap, api]); assert.equal(runtime.state.refreshToken, 'rotated');
 assert.equal(runtime.state.refreshFlight, null);
 await runtime.runRefresh(async () => { calls++; }); assert.equal(calls, 2);
});

test('a failed shared refresh releases the lock without making a session valid', async () => {
 const runtime = new ApplicationRuntime();
 const first = runtime.runRefresh(async () => { throw Error('service unavailable'); });
 const second = runtime.runRefresh(async () => { throw Error('must not execute'); });
 const results = await Promise.allSettled([first, second]);
 assert.equal(results.every(r => r.status === 'rejected'), true);
 assert.equal(runtime.state.accessToken, ''); assert.equal(runtime.state.refreshFlight, null);
 await runtime.runRefresh(async () => {});
});
