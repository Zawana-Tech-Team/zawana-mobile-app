import { createContext, useCallback, useContext, type ReactNode } from 'react';
import { useAuth } from '@/auth/auth-provider';
import { useResource } from '@/booking/use-resource';
import { requestActionable } from './domain';
function usePendingStore() {
 const { api, user } = useAuth();
 const resource = useResource(useCallback(async (signal: AbortSignal) => {
  if (user?.role === 'member') { const [requests, replacements] = await Promise.all([api.getBookingRequests({ signal }), api.getPrivateReplacements({ signal })]); return { requests, replacements, bookings: [] }; }
  const [bookings, replacements] = await Promise.all([api.getStaffBookings({ signal }), api.getPrivateReplacements({ signal })]);
  return { bookings, replacements, requests: [] };
 }, [api, user?.role]), user?.id ?? '', user?.role === 'member' || user?.role === 'coach');
 const count = user?.role === 'member' ? resource.data?.requests.filter(requestActionable).length ?? 0 : (resource.data?.bookings.filter(b => b.status === 'PENDING_COACH_CONFIRMATION').length ?? 0) + (resource.data?.replacements.filter(r => r.status === 'PENDING').length ?? 0);
 return { ...resource, count };
}
const Context = createContext<ReturnType<typeof usePendingStore> | null>(null);
export function PendingActionsProvider({ children }: { children: ReactNode }) { const value = usePendingStore(); return <Context.Provider value={value}>{children}</Context.Provider>; }
export function usePendingActions() { const value = useContext(Context); if (!value) throw new Error('PendingActionsProvider is required'); return value; }
