import { useConnectivity } from "@/connectivity/provider";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { useAuth } from '@/auth/auth-provider';
import { sanitizeAuthError } from '@/auth/errors';
import type { Notification } from '@/coach/domain';
function useNotificationStore() {
 const { api } = useAuth();
 const { reconnect } = useConnectivity();
 const [items, setItems] = useState<Notification[]>([]), [unread, setUnread] = useState(0), [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [loadingMore, setLoadingMore] = useState(false), [hasMore, setHasMore] = useState(false), [error, setError] = useState<string | null>(null);
 const active = useRef(false), lock = useRef(false), revision = useRef(0), controller = useRef<AbortController | null>(null), pages = useRef(1), moreLock = useRef(false);
 const cancelRefresh = useCallback(() => { revision.current++; controller.current?.abort(); }, []);
 const refresh = useCallback(async () => {
  if (lock.current || moreLock.current) return;
  const generation = ++revision.current;
  controller.current?.abort(); const request = new AbortController(); controller.current = request;
  try {
   const results = await Promise.all(Array.from({ length: pages.current }, (_, i) => api.getNotificationsPage(i + 1, { signal: request.signal })));
   if (!active.current || generation !== revision.current) return;
   setItems([...new Map(results.flatMap(r => r.data).map(r => [r.id, r])).values()]); setUnread(results[0].unreadCount); setHasMore(results.at(-1)!.pagination.page < results[0].pagination.totalPages); setError(null);
  } catch (e) { if (active.current && !request.signal.aborted && generation === revision.current) setError(sanitizeAuthError(e).message); }
  finally { if (active.current && generation === revision.current) setLoading(false); }
 }, [api]);
 useEffect(() => {
  active.current = true; void refresh();
  const timer = setInterval(() => void refresh(), 60000), listener = AppState.addEventListener('change', state => { if (state === 'active') void refresh(); });
  return () => { active.current = false; cancelRefresh(); clearInterval(timer); listener.remove(); };
 }, [refresh, cancelRefresh, reconnect]);
 const loadMore = async () => {
  if (!hasMore || moreLock.current || lock.current) return;
  moreLock.current = true; setLoadingMore(true); const generation = ++revision.current; controller.current?.abort();
  try { const result = await api.getNotificationsPage(pages.current + 1); if (!active.current || generation !== revision.current) return; pages.current++; setItems(old => [...new Map([...old, ...result.data].map(n => [n.id, n])).values()]); setUnread(result.unreadCount); setHasMore(result.pagination.page < result.pagination.totalPages); setError(null); }
  catch (e) { if (active.current) setError(sanitizeAuthError(e).message); }
  finally { moreLock.current = false; if (active.current) { setLoadingMore(false); setLoading(false); } }
 };
 const markRead = async (ids: string[]) => {
  if (lock.current || moreLock.current) return false;
  const pending = [...new Set(ids)].filter(id => items.some(item => item.id === id && !item.read));
  if (!pending.length) return true;
  lock.current = true; setBusy(true); setError(null); revision.current++; controller.current?.abort();
  try {
   const results = await Promise.allSettled(pending.map(id => api.readNotification(id)));
   if (!active.current) return false;
   const updated = new Map(results.flatMap(result => result.status === 'fulfilled' ? [[result.value.id, result.value] as const] : []));
   setItems(old => old.map(item => updated.get(item.id) ?? item)); setUnread(value => Math.max(0, value - updated.size));
   const failed = results.filter(result => result.status === 'rejected');
   if (failed.length) setError(`${failed.length} updates could not be saved. Try again.`);
   return failed.length === 0;
  } finally { lock.current = false; if (active.current) { setBusy(false); setLoading(false); } }
 };
 return { items, unread, loading, busy, error, refresh, markRead, hasMore, loadMore, loadingMore };
}
const Context = createContext<ReturnType<typeof useNotificationStore> | null>(null);
export function MemberNotificationProvider({ children }: { children: ReactNode }) { const value = useNotificationStore(); return <Context.Provider value={value}>{children}</Context.Provider>; }
export function useMemberNotifications() { const value = useContext(Context); if (!value) throw new Error('MemberNotificationProvider is required'); return value; }
