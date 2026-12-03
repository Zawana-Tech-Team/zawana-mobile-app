import { LocalizedText as Text, useLanguage } from '@/localization/provider';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '@/auth/auth-provider';
import { useBooking } from '@/booking/provider';
import { useResource } from '@/booking/use-resource';
import { useBookingDateWindow } from '@/booking/use-booking-date-window';
import { availableCourtsForTimes, availableTimeChoices, selectedCourtsSlots } from '@/booking/selection';
import { dateLabel, money, total } from '@/booking/domain';
import { isBookingDateAllowed } from '@/booking/date-policy';
import { MonthCalendar } from '../shared/month-calendar';
import { Button, MemberPage, Notice } from '../member/ui';
import { FloorSelector } from './floor-selector';
import { CourtPlan } from './court-plan';
import { TimePicker } from './time-picker';
import { bookingFloors, courtsOnFloor, courtFloor, type BookingFloor } from './court-presentation';
import { f, useStepBack } from './flow-ui';
import { RentalAction, RentalCartLink, RentalHeader, RentalSummary, rentalStyles } from './rental-presentation';
import { ReplacementFlowScreen } from './replacement-flow-screen';

const steps = ['Dates', 'Time', 'Floor', 'Courts', 'Review'];
const titles = ['Choose dates', 'Choose time', 'Choose a floor', 'Choose courts'];
const hints = ['Choose one day, or several for the same time.', 'Select one or more hours. All times in Yangon.', 'Only floors available for your times can be selected.', 'Choose one or more available courts.'];

export function RentalFlowScreen() {
 const { editId } = useLocalSearchParams<{ editId?: string }>();
 const { t } = useLanguage();
 const { api, user } = useAuth(), booking = useBooking(), window = useBookingDateWindow();
 const editing = booking.slots.find(s => s.id === editId);
 const [step, setStep] = useState(0), [dates, setDates] = useState<string[]>(() => editing ? [editing.date] : []);
 const [times, setTimes] = useState<string[]>(() => editing ? [editing.time] : []);
 const [chosenFloor, setFloor] = useState<BookingFloor | null>(null), [courtIds, setCourtIds] = useState<string[]>(() => editing ? [editing.courtId] : []);
 const [zooming, setZooming] = useState(false), [error, setError] = useState<string | null>(null), [added, setAdded] = useState(false);
 const dateKey = dates.join(',');
 const days = useResource(useCallback((signal: AbortSignal) => Promise.all(dateKey.split(',').filter(Boolean).map(date => api.getCourtAvailability(date, { signal }))), [api, dateKey]), `${user?.id}:${dateKey}:${booking.revision}`, !!dates.length);
 const month = useResource(useCallback((signal: AbortSignal) => api.getCourtMonth(window.month, { signal }), [api, window.month]), `${user?.id}:${window.month}`, step === 0);
 const data = days.data ?? [], courts = data[0]?.courts ?? [];
 const availableCourts = availableCourtsForTimes(data, times), availableIds = new Set(availableCourts.map(c => c.id));
 const availability = Object.fromEntries(courts.map(c => [c.id, { available: availableIds.has(c.id), label: availableIds.has(c.id) ? 'Available' : 'Unavailable' }]));
 const floors = bookingFloors.filter(fl => courtsOnFloor(availableCourts, fl).length > 0);
 const floor = chosenFloor ?? (editing ? courtFloor(courts.find(c => c.id === editing.courtId) ?? { surface: '' }) : null);
 const selected = selectedCourtsSlots(data, courtIds, times), retained = booking.slots.filter(s => s.id !== editing?.id);
 const limit = data.length ? Math.min(...data.map(day => day.maxSelections)) : 0;
 const validDates = !!days.data && !!dates.length && dates.every(d => isBookingDateAllowed(d));
 const validTime = validDates && !!times.length && !!availableCourts.length;
 const ready = step === 0 ? validDates : step === 1 ? validTime : step === 2 ? validTime && !!floor && floors.includes(floor) : validTime && !!selected?.length && courtIds.every(id => availableIds.has(id));
 const locked = booking.pending || booking.restoring || booking.busy;
 const back = useCallback(() => { setZooming(false); setError(null); if (step > 0) setStep(v => v - 1); else if (router.canGoBack()) router.back(); else router.replace('/(member)/services'); }, [step]);
 const enterFloor = useCallback(() => { setZooming(false); setStep(3); }, []);
 useStepBack(step, back);
 const save = (another: boolean) => {
  if (!ready || locked || !selected) return;
  const merged = [...new Map([...retained, ...selected].map(s => [s.id, s])).values()];
  if (merged.length > limit) { setError(`This booking allows up to ${limit} sessions. Remove a court, date or time before continuing.`); return; }
  booking.setDates([...new Set(merged.map(s => s.date))]);
  booking.addSlots(selected, limit, editing ? [editing.id] : []);
  if (another) { setDates([]); setTimes([]); setFloor(null); setCourtIds([]); setStep(0); setAdded(true); setError(null); }
  else router.push('/(member)/book/review');
 };
 const proceed = () => {
  if (!ready || zooming || locked) return;
  setError(null);
  if (step === 2) { setZooming(true); return; }
  if (step < 3) setStep(v => v + 1);
  else save(false);
 };
 const summary = selected?.length && step === 3 ? `${selected.length} ${t('court-hours')} · ${money(total(selected))}` : !dates.length ? t('Select a date to start.') : `${dates.length} ${t(dates.length === 1 ? 'date' : 'dates')}${times.length ? ` · ${times.length} ${t(times.length === 1 ? 'time' : 'times')}` : ''}`;
 return <MemberPage compact sectionLabel="" headerAccessory={<RentalHeader steps={steps} current={step} />} title={titles[step]} subtitle={hints[step]} tab="Book" back onBack={back} scrollKey={step} footer={<View style={rentalStyles.footer}>
  <RentalSummary step={step} text={summary} /><Notice error={error} />
  <RentalAction label={zooming ? 'Opening courts…' : ['Choose time', 'Choose floor', 'Choose courts', editing ? 'Save changes' : 'Review booking'][step]} step={Math.min(4, step + 1)} disabled={!ready || zooming || locked} onPress={proceed} testID="rental-next" />
  {step === 3 && !editing ? <RentalAction secondary label="Add another booking" step={0} disabled={!ready || locked} onPress={() => save(true)} testID="rental-add-another" /> : null}
 </View>}>
  {booking.pending ? <Button secondary label="Recover pending reservation" onPress={() => router.replace('/(member)/book/review')} /> : null}
  {booking.slots.length && !editing ? <RentalCartLink slots={booking.slots} onPress={() => router.push('/(member)/book/review')} /> : null}
  {added && step === 0 ? <Text accessibilityLiveRegion="polite" style={f.caption}>Added to your booking. Choose the next date.</Text> : null}
  <Notice loading={days.loading} error={days.error} onRetry={days.retry} />
  {step === 0 ? <>
   <Notice loading={month.loading} error={month.error} onRetry={month.retry} />
   <MonthCalendar appearance="booking" month={window.month} selected={dates} markers={Object.fromEntries((month.data?.days ?? []).map(d => [d.date, { available: d.available }]))} label="Rental dates" disabled={d => !isBookingDateAllowed(d) || month.data?.days.find(day => day.date === d)?.available === false} onSelect={d => { setDates(prev => editing ? [d] : prev.includes(d) ? prev.filter(v => v !== d) : [...prev, d].sort()); setTimes([]); setCourtIds([]); setFloor(null); setError(null); }} />
  </> : step === 1 ? <>
   <View style={f.card}><Text style={f.strong}>{dates.length === 1 ? dateLabel(dates[0], false) : dates.map(d => dateLabel(d, false)).join(' · ')}</Text>{dates.length > 1 ? <Text style={f.caption}>These times apply to all selected dates. Add another booking for different times.</Text> : null}</View>
   {times.length && !validTime && days.data ? <Text style={f.caption}>These times no longer have an available court. Remove a time or choose another date.</Text> : null}
   <TimePicker appearance="booking" compact multiple={!editing} options={availableTimeChoices(data, editing ? [] : times).map(t => ({ ...t, detail: t.available ? 'Available' : 'Unavailable' }))} selected={times} testPrefix="rental-time" onSelect={time => { setTimes(prev => editing ? [time] : prev.includes(time) ? prev.filter(t => t !== time) : [...prev, time]); setFloor(null); setCourtIds([]); setError(null); }} />
  </> : <>
   <View style={f.card}><Text style={f.strong}>{dates.length === 1 ? dateLabel(dates[0], false) : `${dates.length} dates selected`}</Text><Text style={f.caption}>{times.join(' · ')}</Text></View>
   {step === 2 ? <><FloorSelector floor={floor} zooming={zooming} availableFloors={floors} disabled={!days.data || zooming} onSelect={value => { if (value !== floor) setCourtIds([]); setFloor(value); }} onEntered={enterFloor} />{days.data && !floors.length ? <Text style={f.caption}>No floor is available for these times. Go back to adjust your selection.</Text> : null}</> : <>
    {floor ? <CourtPlan compact courts={courtsOnFloor(courts, floor)} floor={floor} selectedIds={courtIds} availability={availability} onSelect={c => { setCourtIds(prev => editing ? [c.id] : prev.includes(c.id) ? prev.filter(v => v !== c.id) : [...prev, c.id]); setError(null); }} /> : null}
    {courtIds.filter(id => !availableIds.has(id)).map(id => <Button key={id} secondary label={`Remove unavailable ${courts.find(c => c.id === id)?.name ?? 'court'}`} onPress={() => setCourtIds(prev => prev.filter(v => v !== id))} />)}
   </>}
  </>}
 </MemberPage>;
}
export function ChangeRentalScreen() { return <ReplacementFlowScreen />; }
