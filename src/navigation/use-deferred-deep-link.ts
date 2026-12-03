import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { addEventListener, getInitialURL } from 'expo-linking';
import { router } from 'expo-router';
import { useAuth } from '@/auth/auth-provider';
import { deepLinkDestination, type DeepLinkDestination } from './deep-links';
/** Keep the destination through sign-in; never reuse a consumed link for a later account. */
export function useDeferredDeepLink() {
 const { status, user } = useAuth();
 const consumed = useRef<DeepLinkDestination | null>(null);
 const [pending, setPending] = useState<DeepLinkDestination | null>(null);
 useEffect(() => {
  if (Platform.OS === 'web') return;
  let active = true;
  const capture = (url: string | null) => { if (active && url) setPending(deepLinkDestination(url)); };
  void getInitialURL().then(capture).catch(() => {});
  const listener = addEventListener('url', event => capture(event.url));
  return () => { active = false; listener.remove(); };
 }, []);
 useEffect(() => {
  if (status !== 'authenticated' || !pending || !user || consumed.current === pending) return;
  consumed.current = pending;
  if (pending.role !== user.role) return;
  const href = pending.href;
  if (href.pathname === '/(member)/bookings/[id]') router.replace({ pathname: href.pathname, params: { id: href.params!.id } });
  else if (href.pathname === '/(staff)/sessions/[id]') router.replace({ pathname: href.pathname, params: { id: href.params!.id } });
  else router.replace({ pathname: href.pathname, params: href.params });
 }, [status, user, pending]);
}
