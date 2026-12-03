import { LocalizedText as Text } from "@/localization/provider";
import { useCallback, useRef, useState } from 'react';
import { randomUUID } from 'expo-crypto';
import { View } from 'react-native';
import { useAuth } from '@/auth/auth-provider';
import { useResource } from '@/booking/use-resource';
import { useFormTask } from '@/hooks/use-form-task';
import { Notice, money, shortDate } from './ui';
import { MembershipAction, membershipStyles as s } from './membership-presentation';
import { ContextSurface } from '../shared/context-surface';
import { f } from '../booking/flow-ui';
export function RenewPackageSheet({ id, onClose, onComplete }: { id: string; onClose: () => void; onComplete: () => void }) {
 const { api, user } = useAuth(), task = useFormTask();
 const resource = useResource(useCallback((signal: AbortSignal) => api.getRenewalQuote(id, { signal }), [api, id]), `${user?.id}:${id}`);
 const operation = useRef<{ revision: string; key: string } | null>(null), [completed, setCompleted] = useState(false);
 const quote = resource.data;
 const renew = () => void task.run(async () => {
  // Retain the exact key and body after an ambiguous response; the server returns its committed receipt.
  if (!quote) return;
  if (!operation.current || operation.current.revision !== quote.revision) operation.current = { revision: quote.revision, key: randomUUID() };
  try { await api.renewPackage(id, operation.current.revision, operation.current.key); setCompleted(true); onComplete(); }
  catch (error) { resource.retry(); throw error; }
 });
 return <ContextSurface title="Renew package" icon="retail" variant="profile" visible busy={task.loading} onClose={onClose} footer={quote && !completed ? <MembershipAction label="Confirm simulated payment & renewal" testID="package-confirm-renewal" busy={task.loading} onPress={renew} /> : undefined}>
  <Notice loading={resource.loading} error={resource.error ?? task.error} onRetry={resource.retry} />
  {completed ? <Text accessibilityLiveRegion="polite" style={f.title}>Package renewed successfully.</Text> : quote ? <>
   <Text style={s.title}>{quote.packageName}</Text>
   <View style={s.panel} accessible accessibilityLabel={`${quote.carriedSessions} remaining plus ${quote.newSessions} new equals ${quote.totalSessions} sessions`}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
     <View style={{ flex: 1, gap: 4 }}><Text style={s.price}>{quote.carriedSessions}</Text><Text style={s.caption}>remaining</Text></View>
     <Text translate={false} style={s.price}>+</Text>
     <View style={{ flex: 1, gap: 4 }}><Text style={s.price}>{quote.newSessions}</Text><Text style={s.caption}>new sessions</Text></View>
    </View>
    <View style={{ borderTopWidth: 1, borderColor: '#E5E2D9', paddingTop: 14, gap: 4 }}><Text style={s.price}>{quote.totalSessions} <Text style={s.section}>total sessions</Text></Text><Text style={s.caption}>Your remaining sessions carry over.</Text></View>
   </View>
   <Text style={s.caption}>Valid {shortDate(quote.startDate)} – {shortDate(quote.expiryDate)}. Validity restarts from the renewal date.</Text>
   <Text style={s.price}>{money(quote.price)}</Text>
   <View style={s.panel}><Text style={s.section}>Simulated payment</Text><Text style={s.caption}>No real money is charged. Confirm to renew this package.</Text></View>
  </> : null}
 </ContextSurface>;
}
