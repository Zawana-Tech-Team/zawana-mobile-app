import { LocalizedText as Text } from "@/localization/provider";
import { useCallback, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { useAuth } from '@/auth/auth-provider';
import { useBooking } from '@/booking/provider';
import { usePendingActions } from '@/activity/provider';
import { statusLabel, replacementConsent } from '@/activity/domain';
import { useResource } from '@/booking/use-resource';
import { yangonDate } from '@/booking/private-course';
import { attendanceStart, shiftMonth } from '@/attendance/domain';
import { useFormTask } from '@/hooks/use-form-task';
import { MonthCalendar } from '../shared/month-calendar';
import { Button, MemberPage, Notice, money, shortDate } from '../member/ui';
import { FloorSelector } from './floor-selector';
import { CourtPlan } from './court-plan';
import { TimePicker } from './time-picker';
import { bookingFloors, courtsOnFloor, type BookingFloor } from './court-presentation';
import { f, StepProgress, useStepBack } from './flow-ui';

/** Both booking types retain their normal selection controls; server slots preserve duration and coach assignment. */
export function ReplacementFlowScreen() {
 const { id: rawId, requestId: rawRequest } = useLocalSearchParams<{ id?: string; requestId?: string }>();
 const id = typeof rawId === 'string' ? rawId : '', requestId = typeof rawRequest === 'string' ? rawRequest : undefined;
 const { api, user } = useAuth(), booking = useBooking(), pending = usePendingActions(), task = useFormTask();
 const [step, setStep] = useState(0), [date, setDate] = useState(''), [month, setMonth] = useState(yangonDate().slice(0, 7));
 const [time, setTime] = useState(''), [floor, setFloor] = useState<BookingFloor | null>(null), [courtId, setCourtId] = useState(''), [zooming, setZooming] = useState(false);
 const [ackRevision, setAckRevision] = useState(''), [paymentRevision, setPaymentRevision] = useState(''), [result, setResult] = useState('');
 const session = useResource(useCallback(() => api.startReschedule(id, requestId), [api, id, requestId]), `${user?.id}:${id}:${requestId}`, !!id);
 const context = session.data;
 const catalog = useResource(useCallback((signal: AbortSignal) => api.getCourtAvailability(yangonDate(), { signal }), [api]), user?.id ?? '', !!context);
 const courts = catalog.data?.courts ?? [], courtKey = courts.map(c => c.id).join(',');
 const availability = useResource(useCallback(async (signal: AbortSignal) => Promise.all(courtKey.split(',').filter(Boolean).map(async courtId => ({ courtId, ...await api.getReplacementSlots(context!.id, date, courtId, { signal }) }))), [api, context, date, courtKey]), `${context?.id}:${date}:${courtKey}`, !!context && !!date && !!courtKey && step < 4);
 const times = [...new Set((availability.data ?? []).flatMap(a => a.slots.map(s => s.time)))].map(value => { const parts = value.split(/\s*[—–]\s*|\s+-\s+/); return { time: value, startMinute: attendanceStart(parts[0]), endMinute: attendanceStart(parts[1] ?? parts[0]), available: !!availability.data?.some(a => a.slots.some(s => s.time === value && s.available)), detail: 'Duration preserved' }; });
 const courtAvailability = Object.fromEntries(courts.map(c => [c.id, { available: !!availability.data?.find(a => a.courtId === c.id)?.slots.some(s => s.time === time && s.available), label: 'Unavailable' }]));
 const floors = bookingFloors.filter(fl => courtsOnFloor(courts, fl).some(c => courtAvailability[c.id]?.available));
 const target = { date, time, courtId };
 const quote = useResource(useCallback((signal: AbortSignal) => api.quoteReplacement(context!.id, { date, time, courtId }, { signal }), [api, context, date, time, courtId]), `${context?.id}:${date}:${time}:${courtId}`, step === 4 && !!context);
 const q = quote.data;
 const acknowledged = !!q && ackRevision === q.revision, paymentConfirmed = !!q && paymentRevision === q.revision;
 const steps = ['Date','Time','Floor','Court','Review'];
 const ready = !!context?.eligibility.eligible && (step === 0 ? !!date : step === 1 ? times.some(t => t.time === time && t.available) : step === 2 ? !!floor && floors.includes(floor) : step === 3 ? !!courtAvailability[courtId]?.available : replacementConsent(q, ackRevision, paymentRevision));
 const back = useCallback(() => { if (task.loading) return; if (step > 0) { setStep(v => v - 1); setZooming(false); } else router.back(); }, [step, task.loading]);
 useStepBack(step, back);
 const enterFloor = useCallback(() => { setZooming(false); setStep(3); }, []);
 const confirm = () => void task.run(async () => {
  if (!context || !q || !ready) return;
  try {
   const response = await api.confirmReplacement(context.id, { target, revision: q.revision, acknowledged, paymentConfirmed });
   setResult(context.kind === 'private_course' && response.status !== 'COMPLETED' ? 'Awaiting coach approval. Your original session remains reserved.' : statusLabel(response.status));
   booking.invalidate(); pending.retry();
  } catch (error) {
   // A fresh quote is required after any conflict or ambiguous response. Do not replay automatically.
   quote.retry(); availability.retry(); setAckRevision(''); setPaymentRevision('');
   throw error;
  }
 });
 return <MemberPage compact sectionLabel="" title={result ? 'Replacement update' : step === 4 ? 'Review replacement' : `Choose ${steps[step].toLowerCase()}`} subtitle={context?.kind === 'private_course' ? `${context.booking.title} · ${context.booking.coachName ?? 'Assigned coach'} · Private course` : 'Court rental · Self-reschedule'} tab="Activity" back onBack={back} headerAccessory={!result ? <StepProgress compact steps={steps} current={step} /> : undefined} footer={result ? <Button label="View requests" onPress={() => router.replace({ pathname: '/(member)/bookings', params: { section: 'requests' } })} /> : <View style={{ gap: 8 }}><Notice error={task.error} /><Button label={step === 4 ? context?.kind === 'private_course' ? 'Submit to coach' : q?.priceDifference != null && q.priceDifference > 0 ? 'Confirm simulated payment & replacement' : 'Confirm replacement' : step === 2 ? 'Find available courts' : step === 3 ? 'Review replacement' : `Choose ${steps[step + 1]?.toLowerCase()}`} busy={task.loading} disabled={!ready || zooming} onPress={() => { task.setError(null); if (step === 4) confirm(); else if (step === 2) setZooming(true); else setStep(v => v + 1); }} /></View>}>
  <Notice loading={session.loading || catalog.loading} error={session.error ?? catalog.error} onRetry={() => { session.retry(); catalog.retry(); }} />
  {result ? <View style={f.card} accessibilityLiveRegion="polite"><Text style={f.title}>{result}</Text></View> : <>
   {context ? <Text style={f.caption}>{context.eligibility.message} Your original session stays reserved until the replacement is confirmed.</Text> : null}
   {step === 0 ? <MonthCalendar month={month} selected={date ? [date] : []} label="Replacement date" onPrevious={() => setMonth(shiftMonth(month, -1))} onNext={() => setMonth(shiftMonth(month, 1))} previousDisabled={month <= yangonDate().slice(0, 7)} disabled={d => d < yangonDate()} onSelect={d => { setDate(d); setTime(''); setCourtId(''); setFloor(null); setAckRevision(''); setPaymentRevision(''); }} /> : step === 1 ? <><Notice loading={availability.loading} error={availability.error} onRetry={availability.retry} /><TimePicker compact options={times} selected={time ? [time] : []} testPrefix="replacement-time" onSelect={v => { setTime(v); setCourtId(''); setFloor(null); }} /></> : step === 2 ? <><Notice loading={availability.loading} error={availability.error} onRetry={availability.retry} /><FloorSelector floor={floor} zooming={zooming} availableFloors={floors} onSelect={v => { setFloor(v); setCourtId(''); }} onEntered={enterFloor} disabled={!availability.data} /></> : step === 3 ? <><Notice loading={availability.loading} error={availability.error} onRetry={availability.retry} />{floor ? <CourtPlan compact courts={courtsOnFloor(courts, floor)} floor={floor} selectedIds={courtId ? [courtId] : []} availability={courtAvailability} onSelect={c => setCourtId(c.id)} /> : null}</> : <>
    <Notice loading={quote.loading} error={quote.error} onRetry={() => { setAckRevision(''); setPaymentRevision(''); quote.retry(); }} />
    {context ? <View style={f.card}><Text style={f.kicker}>ORIGINAL BOOKING</Text><Text style={f.title}>{context.booking.title}</Text><Text style={f.caption}>{context.original.courtName ?? 'Original court'} · {shortDate(context.original.date)} · {context.original.time}</Text></View> : null}
    {q ? <View style={f.card}><Text style={f.kicker}>REPLACEMENT</Text><Text style={f.title}>{q.courtName} · {floor}</Text><Text style={f.caption}>{shortDate(date)} · {time}</Text><Text style={f.strong}>{money(q.newPrice)}</Text>
     {q.priceDifference === null ? <Text style={f.caption}>Staff will review your existing payment. Your original booking remains in place.</Text> : q.priceDifference < 0 ? <><Text style={f.caption}>Your replacement costs {money(-q.priceDifference)} less. This difference will not be refunded. Do you wish to continue?</Text><Button secondary label={acknowledged ? '✓ Difference acknowledged' : 'I acknowledge the non-refundable difference'} onPress={() => setAckRevision(v => v === q.revision ? '' : q.revision)} /></> : q.priceDifference > 0 ? <><Text style={f.strong}>Additional amount · {money(q.priceDifference)}</Text><Text style={f.caption}>The current payment workflow is simulated. No real money is charged by this confirmation.</Text><Button secondary label={paymentConfirmed ? '✓ Simulated payment confirmed' : 'Confirm simulated additional payment'} onPress={() => setPaymentRevision(v => v === q.revision ? '' : q.revision)} /></> : <Text style={f.caption}>No additional payment.</Text>}
     {context?.kind === 'private_course' ? <Text style={f.caption}>Your assigned coach must approve this replacement.</Text> : null}
    </View> : null}
   </>}
  </>}
 </MemberPage>;
}
