import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { router } from 'expo-router';
import { randomUUID } from 'expo-crypto';
import { useAuth } from '@/auth/auth-provider';
import { useConnectivity } from '@/connectivity/provider';
import { useLanguage, LocalizedText as Text } from '@/localization/provider';
import { sanitizeAuthError } from '@/auth/errors';
import { ContextSurface } from '@/components/shared/context-surface';
import { Button, Notice, s } from '@/components/member/ui';
import { nativePushSupported, prepareNativePush, setPushOwner, rememberPushRegistration, disableNativePush, flushPushRevocation, listenForPush, openPushSettings } from './push';
import type { PushConfig, PushEnvelope } from './push-types';
import { notificationHref } from './navigation';
const Context = createContext<{ supported: boolean; configured: boolean; enabled: boolean; busy: boolean; error: string | null; enable: () => Promise<void>; disable: () => Promise<void>; settings: () => Promise<void> } | null>(null);
export function NativePushProvider({ children }: { children: ReactNode }) {
 const { api, user, status } = useAuth(), preferences = useLanguage(), { reconnect } = useConnectivity();
 const owner = status === 'authenticated' && user && ['member','coach'].includes(user.role) ? user.id : null;
 const binding = useMemo(() => owner ? randomUUID() : '', [owner]);
 const identity = useRef({ owner, binding });
 useLayoutEffect(() => { identity.current = { owner, binding }; }, [owner, binding]);
 const [config, setConfig] = useState<{ owner: string; value: PushConfig } | null>(null), [error, setError] = useState<string | null>(null), [busy, setBusy] = useState(false), [registered, setRegistered] = useState<string | null>(null);
 const [pending, setPending] = useState<PushEnvelope | null>(null), consumed = useRef<PushEnvelope | null>(null);
 const queue = useRef<Promise<unknown>>(Promise.resolve());
 const configuration = config?.owner === owner ? config.value : null;
 useEffect(() => {
  if (!nativePushSupported || !owner) return;
  const controller = new AbortController();
  void api.getNativePushConfig({ signal: controller.signal }).then(value => { if (!controller.signal.aborted) { setConfig({ owner, value }); setError(null); } }).catch(e => { if (!controller.signal.aborted) setError(sanitizeAuthError(e).message); });
  return () => controller.abort();
 }, [api, owner, reconnect]);
 const synchronize = useCallback((requestPermission: boolean) => {
  const execute = async () => {
   if (!owner || !configuration?.configured || !configuration.projectId) throw new Error('Mobile alerts are not available right now.');
   const stillCurrent = () => identity.current.owner === owner && identity.current.binding === binding;
   await flushPushRevocation(api);
   const registration = await prepareNativePush(configuration.projectId, preferences.sound, binding, requestPermission);
   if (!stillCurrent()) return;
   if (!registration) { await disableNativePush(api, owner); setRegistered(null); throw new Error('Notifications are disabled in device settings.'); }
   await api.registerNativePush({ ...registration, language: preferences.language });
   if (!stillCurrent()) { await api.revokeNativePush(registration); return; }
   await rememberPushRegistration(registration, owner);
   if (!stillCurrent()) { await api.revokeNativePush(registration); return; }
   setPushOwner(owner, preferences.sound); setRegistered(owner); setError(null);
  };
  const next = queue.current.then(execute, execute); queue.current = next.catch(() => {}); return next;
 }, [api, owner, binding, configuration, preferences.sound, preferences.language]);
 useEffect(() => {
  setPushOwner(null);
  if (!nativePushSupported || !owner || !preferences.ready) return;
  if (!preferences.pushEnabled) { void disableNativePush(api, owner).catch(e => setError(sanitizeAuthError(e).message)); return; }
  if (!configuration?.configured) return;
  let active = true;
  const run = () => { void synchronize(false).catch(e => { if (active) setError(e instanceof Error ? e.message : 'Mobile alerts could not reconnect.'); }); };
  run(); const listener = AppState.addEventListener('change', state => { if (state === 'active') run(); });
  return () => { active = false; setPushOwner(null); listener.remove(); };
 }, [api, owner, preferences.ready, preferences.pushEnabled, configuration, synchronize, reconnect]);
 useEffect(() => {
  if (!nativePushSupported) return;
  return listenForPush(() => {}, setPending, () => { if (preferences.pushEnabled) void synchronize(false).catch(() => {}); });
 }, [preferences.pushEnabled, synchronize]);
 useEffect(() => {
  if (!owner || !pending || !preferences.ready || consumed.current === pending) return;
  consumed.current = pending;
  if (pending.userId !== owner || !preferences.pushEnabled) return;
  const controller = new AbortController(), role = user?.role ?? ''; 
  void (async () => {
   const item = await api.getNativePushNotification(pending.notificationId, { signal: controller.signal });
   const href = await notificationHref(api, item, role);
   if (controller.signal.aborted || identity.current.owner !== owner || !href) return;
   await api.readNotification(item.id);
   if (!controller.signal.aborted && identity.current.owner === owner) router.push(href);
  })().catch(e => { if (!controller.signal.aborted) setError(sanitizeAuthError(e).message); });
  return () => controller.abort();
 }, [api, owner, pending, preferences.ready, preferences.pushEnabled, user?.role]);
 const enable = async () => {
  setBusy(true); setError(null);
  try { await synchronize(true); if (identity.current.owner === owner) await preferences.setPreferences({ pushEnabled: true, pushPrompted: true }); }
  catch (e) { setError(e instanceof Error ? e.message : 'Could not enable mobile alerts.'); }
  finally { setBusy(false); }
 };
 const disable = async () => {
  setPushOwner(null); setBusy(true); setError(null);
  try { await preferences.setPreferences({ pushEnabled: false, pushPrompted: true }); await disableNativePush(api, owner ?? undefined); setRegistered(null); }
  catch (e) { setError(sanitizeAuthError(e).message); }
  finally { setBusy(false); }
 };
 const prompt = !!owner && nativePushSupported && !!configuration?.configured && preferences.ready && !preferences.pushPrompted;
 return <Context.Provider value={{ supported: nativePushSupported, configured: !!configuration?.configured, enabled: registered === owner && !!owner && preferences.pushEnabled, busy, error, enable, disable, settings: openPushSettings }}>
  {children}
  <ContextSurface title="Stay up to date" visible={prompt} busy={busy} onClose={() => { void preferences.setPreferences({ pushPrompted: true }).catch(() => {}); }} footer={<><Button label="Enable notifications" busy={busy} onPress={() => void enable()} /><Button secondary label="Not now" disabled={busy} onPress={() => { void preferences.setPreferences({ pushPrompted: true }).catch(() => {}); }} /></>}><Text style={s.body}>Get booking updates, payment reminders and requests that need your response. Your device will ask whether ZAWANA may send notifications.</Text><Notice error={error} /></ContextSurface>
 </Context.Provider>;
}
export function useNativePush() { const value = useContext(Context); if (!value) throw new Error('NativePushProvider is required'); return value; }
