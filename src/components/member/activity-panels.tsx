import { LocalizedText as Text } from "@/localization/provider";
import { useCallback, useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import { useAuth } from '@/auth/auth-provider';
import { usePendingActions } from '@/activity/provider';
import { requestActionable, requestGroups, statusLabel, type BookingRequest } from '@/activity/domain';
import { useResource } from '@/booking/use-resource';
import { useFormTask } from '@/hooks/use-form-task';
import { memberBookingHref } from '@/booking/member-navigation';
import { Button, Confirm, Notice, money, shortDate } from './ui';
import { f } from '../booking/flow-ui';
import { Segments } from '../shared/controls';

export function ActivityRequests() {
 const { api } = useAuth(), pending = usePendingActions(), task = useFormTask();
 const [history, setHistory] = useState(false), [limit, setLimit] = useState(20), [message, setMessage] = useState('');
 const [decision, setDecision] = useState<{ row: BookingRequest; action: 'REFUND_REQUESTED' | 'ADMIN_HANDLING' } | null>(null);
 const requests = (pending.data?.requests ?? []).filter(r => history ? !requestActionable(r) : requestActionable(r));
 const proposals = (pending.data?.replacements ?? []).filter(r => history ? r.status !== 'PENDING' : r.status === 'PENDING');
 return <>
  <Segments label="Request history" value={history ? 'history' : 'pending'} onChange={v => { setHistory(v === 'history'); setLimit(20); }} options={[{ value: 'pending', label: 'Needs action' }, { value: 'history', label: 'History' }]} />
  <Notice loading={pending.loading} error={pending.error ?? (decision ? null : task.error)} onRetry={pending.retry} />
  {message ? <Text accessibilityLiveRegion="polite" style={f.strong}>{message}</Text> : null}
  {requestGroups(requests.slice(0, limit)).map(group => <View key={group[0].batchId ?? group[0].id} style={{ gap: 12 }}>
   <Text style={f.title}>{group.length} {group.length === 1 ? 'Request' : 'Requests'} · Important Booking Notice</Text>
   <Text style={f.caption}>{/maintenance/i.test(group[0].reason) ? 'We apologise for the disruption caused by essential maintenance. Please choose how we can help with each affected booking.' : 'We apologise for the disruption to your booking due to an event. Please choose how we can help with each affected booking.'}</Text>
   <Text style={f.kicker}>AFFECTED BOOKINGS</Text>
   {group.map(r => <View key={r.id} style={f.card}>
    <Text style={f.strong}>{r.booking.title}</Text><Text style={f.caption}>{r.originalCourtName ?? r.oldSchedule.courtName ?? r.booking.court?.name ?? 'Original court'}{r.booking.court?.floor != null ? ` · Floor ${r.booking.court.floor}` : ''}</Text>
    <Text style={f.caption}>{shortDate(r.oldSchedule.date)} · {r.oldSchedule.time}</Text><Text style={f.strong}>{statusLabel(r.status)}</Text>
    {requestActionable(r) ? <><Button label="Accept / Self-reschedule" busy={task.loading} onPress={() => router.push({ pathname: '/(member)/book/change', params: { id: r.bookingId, requestId: r.id } })} /><Button secondary label="Request refund" disabled={task.loading} onPress={() => setDecision({ row: r, action: 'REFUND_REQUESTED' })} />{r.kind === 'court' ? <Button secondary label="Admin Handle" disabled={task.loading} onPress={() => setDecision({ row: r, action: 'ADMIN_HANDLING' })} /> : null}</> : null}
   </View>)}
  </View>)}
  {proposals.slice(0, limit).map(r => <View key={r.id} style={f.card}><Text style={f.title}>{r.booking.title}</Text><Text style={f.strong}>{statusLabel(r.status)}</Text><Text style={f.caption}>Original · {r.originalCourtName} · {shortDate(r.original.date)} · {r.original.time}</Text><Text style={f.caption}>Replacement · {r.courtName} · {shortDate(r.date)} · {r.time}</Text>{r.reviewReason ? <Text style={f.caption}>{r.reviewReason}</Text> : null}{r.status === 'PENDING' ? <Button secondary label="Withdraw proposal" busy={task.loading} onPress={() => void task.run(async () => { await api.decideReplacement(r.id, 'withdraw', 'Member withdrew replacement proposal'); pending.retry(); })} /> : null}</View>)}
  {pending.data && !requests.length && !proposals.length ? <View style={f.card}><Text style={f.title}>{history ? 'No completed requests yet.' : 'You’re all caught up.'}</Text></View> : null}
  {requests.length > limit || proposals.length > limit ? <Button secondary label="Load more requests" onPress={() => setLimit(n => n + 20)} /> : null}
  <Confirm visible={!!decision} title={decision?.action === 'REFUND_REQUESTED' ? 'Request a refund review?' : 'Ask staff to handle this booking?'} body="Your original booking remains in place until the existing review process is complete." label="Confirm request" busy={task.loading} error={task.error} onClose={() => setDecision(null)} onConfirm={() => void task.run(async () => { if (!decision) return; await api.respondBookingRequest(decision.row.id, decision.action); setMessage(decision.action === 'REFUND_REQUESTED' ? 'Refund review requested.' : 'Staff assistance requested.'); setDecision(null); pending.retry(); })} />
 </>;
}
export function ActivityRefunds() {
 const { api, user } = useAuth(), pending = usePendingActions(), [limit, setLimit] = useState(20);
 const resource = useResource(useCallback((signal: AbortSignal) => api.getMemberRefunds({ signal }), [api]), user?.id ?? '');
 const unresolved = (pending.data?.requests ?? []).filter(r => r.status === 'REFUND_REQUESTED');
 return <><Notice loading={resource.loading || pending.loading} error={resource.error ?? pending.error} onRetry={() => { resource.retry(); pending.retry(); }} />
  {unresolved.slice(0, limit).map(r => <View key={r.id} style={f.card}><Text style={f.title}>{r.booking.title}</Text><Text style={f.strong}>Refund review requested</Text><Text style={f.caption}>{shortDate(r.oldSchedule.date)} · {r.oldSchedule.time}</Text><Button secondary label="View booking" onPress={() => router.push(memberBookingHref({ id: r.bookingId, kind: r.kind }))} /></View>)}
  {resource.data?.slice(0, limit).map(r => <View key={r.id} style={f.card}><Text style={f.title}>{r.booking.title}</Text><Text style={f.strong}>{money(r.amount)} · {statusLabel(r.status)}</Text><Text style={f.caption}>{new Date(r.processedAt).toLocaleString('en-GB', { timeZone: 'Asia/Yangon' })} · {r.method}</Text><Text selectable style={f.caption}>{r.booking.code} · {r.id}</Text><Button secondary label="View booking" onPress={() => router.push(memberBookingHref({ id: r.bookingId, kind: r.booking.kind }))} /></View>)}
  {resource.data && !resource.data.length && !unresolved.length ? <Text style={f.caption}>No refund records yet.</Text> : null}
  {(resource.data?.length ?? 0) > limit || unresolved.length > limit ? <Button secondary label="Load more refunds" onPress={() => setLimit(v => v + 20)} /> : null}
 </>;
}
