import { LocalizedTextInput as TextInput, LocalizedText as Text } from "@/localization/provider";
import { useState } from 'react';
import {  View} from 'react-native';
import { useAuth } from '@/auth/auth-provider';
import { usePendingActions } from '@/activity/provider';
import { statusLabel, type PrivateReplacement } from '@/activity/domain';
import { useFormTask } from '@/hooks/use-form-task';
import { Button, Confirm, Notice, shortDate } from '../member/ui';
import { DetailSheet, QuietRow } from '../shared/quiet-ui';
import { Segments } from '../shared/controls';
import { Empty, PageMore, w } from './ui';
import { a } from '../attendance/ui';
export function ReplacementRequests() {
 const { api } = useAuth(), pending = usePendingActions(), task = useFormTask();
 const [history, setHistory] = useState(false), [limit, setLimit] = useState(20), [notes, setNotes] = useState<PrivateReplacement | null>(null), [reason, setReason] = useState(''), [feedback, setFeedback] = useState('');
 const [decision, setDecision] = useState<{ row: PrivateReplacement; approve: boolean } | null>(null);
 const rows = (pending.data?.replacements ?? []).filter(r => history ? r.status !== 'PENDING' : r.status === 'PENDING');
 return <>
  <Segments label="Replacement status" value={history ? 'history' : 'pending'} onChange={v => { setHistory(v === 'history'); setLimit(20); }} options={[{ value: 'pending', label: 'Pending' }, { value: 'history', label: 'History' }]} />
  <Notice loading={pending.loading} error={pending.error ?? (decision ? null : task.error)} onRetry={pending.retry} />
  {feedback ? <Text accessibilityLiveRegion="polite" style={a.title}>{feedback}</Text> : null}
  {rows.slice(0, limit).map(r => <View key={r.id} style={a.card}><Text style={a.title}>{r.customerName}</Text><Text style={a.muted}>{r.booking.title}</Text><Text style={a.kicker}>{statusLabel(r.status)}</Text><Text style={a.muted}>Original · {r.originalCourtName} · {shortDate(r.original.date)} · {r.original.time}</Text><Text style={a.muted}>Replacement · {r.courtName} · {shortDate(r.date)} · {r.time}</Text><QuietRow title="Notes & decision details" onPress={() => setNotes(r)} />{r.status === 'PENDING' ? <><Button label="Approve New Time" disabled={task.loading} onPress={() => { task.setError(null); setReason(''); setDecision({ row: r, approve: true }); }} /><Button secondary label="Keep Original Time" disabled={task.loading} onPress={() => { task.setError(null); setReason(''); setDecision({ row: r, approve: false }); }} /></> : null}</View>)}
  {pending.data && !rows.length ? <Empty title={history ? 'No replacement decisions yet.' : 'All replacement requests reviewed.'} /> : null}
  <PageMore total={rows.length} shown={limit} onMore={() => setLimit(v => v + 20)} />
  <DetailSheet title="Replacement notes" visible={!!notes} onClose={() => setNotes(null)}><Text style={a.muted}>{notes?.reason}</Text>{notes?.reviewReason ? <Text style={a.muted}>{notes.reviewReason}</Text> : null}</DetailSheet>
  <Confirm visible={!!decision} title={decision?.approve ? 'Approve the new time?' : 'Keep the original time?'} body={decision?.approve ? 'The server will recheck availability and the original booking before applying this change.' : 'A reason is required. The member’s original booking will remain in place.'} label={decision?.approve ? 'Approve New Time' : 'Keep Original Time'} busy={task.loading} error={task.error} onClose={() => setDecision(null)} onConfirm={() => void task.run(async () => {
   if (!decision) return;
   if (!decision.approve && reason.trim().length < 3) { task.setError('Please give a reason of at least 3 characters.'); return; }
   const result = await api.decideReplacement(decision.row.id, decision.approve ? 'approve' : 'reject', reason.trim() || 'Coach approved the replacement time');
   setFeedback(statusLabel(result.status)); setDecision(null); pending.retry();
  })}><TextInput accessibilityLabel="Reason for replacement decision" placeholder={decision?.approve ? 'Optional note' : 'Required reason'} value={reason} onChangeText={setReason} multiline maxLength={1000} editable={!task.loading} style={w.search} /></Confirm>
 </>;
}
