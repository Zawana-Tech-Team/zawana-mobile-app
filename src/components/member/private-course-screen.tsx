import { mediaUrl } from '@/booking/media';
import { LocalizedText as Text } from "@/localization/provider";
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet,  View} from 'react-native';
import { useAuth } from '@/auth/auth-provider';
import type { AuthApi } from '@/auth/api';
import { AuthError } from '@/auth/errors';
import { useResource } from '@/booking/use-resource';
import { yangonDate } from '@/booking/private-course';
import { shiftMonth } from '@/attendance/domain';
import { useFormTask } from '@/hooks/use-form-task';
import { brand } from '@/design/tokens';
import { MonthCalendar } from '../shared/month-calendar';
import { FloorSelector } from '../booking/floor-selector';
import { CourtPlan } from '../booking/court-plan';
import { TimePicker } from '../booking/time-picker';
import { bookingFloors, courtsOnFloor, type BookingFloor } from '../booking/court-presentation';
import { f, useStepBack } from '../booking/flow-ui';
import { MemberPage, Notice, money, shortDate } from './ui';
import { PackageChoice, CoachChoice, eligibleCoaches } from './private-course-choices';
import { ReviewLocationPreview } from '../booking/review-location-preview';
import { PrivateCourseAction, PrivateCourseHeader, PrivateCourseSummary } from './private-course-presentation';
import { AuthIcon } from '../auth/ui/auth-icon';
import { LinkButton } from '../booking/ui';

const steps = ['Package', 'Coach', 'Date', 'Time', 'Floor', 'Court', 'Review'];
const titles = ['Choose a package', 'Choose a coach', 'Choose a date', 'Choose a time', 'Choose a floor', 'Choose a court', 'Review your session'];
const instructions = ['Choose the training that suits your game.', 'Choose your coach or view their profile.', 'Choose a day for your private session.', 'Choose one session · Yangon time', 'Choose a floor with an available court.', 'Tap an available court to select it.', 'Coach acceptance and payment are required.'];
async function loadCourtSchedule(api: AuthApi, courtKey: string, courseId: string, coachId: string, date: string, durationMinutes: number, signal: AbortSignal) {
  return Promise.all(courtKey.split(',').filter(Boolean).map(courtId => api.getPrivateCourseAvailability({ courseId, coachId, date, durationMinutes, courtId }, { signal })));
}
function useCourtSchedule(api: AuthApi, courtKey: string, courseId: string, coachId: string, date: string, duration: number, identity: string, enabled: boolean) {
  const load = useCallback((signal: AbortSignal) => loadCourtSchedule(api, courtKey, courseId, coachId, date, duration, signal), [api, courtKey, courseId, coachId, date, duration]);
  return useResource(load, `${identity}:${courseId}:${coachId}:${date}:${duration}:${courtKey}`, enabled);
}
export function PrivateCourseScreen() {
  const { api, user } = useAuth();
  const { profileCoachId, profileCourseId } = useLocalSearchParams<{ profileCoachId?: string; profileCourseId?: string }>();
  const task = useFormTask();
  const [step, setStep] = useState(0);
  const [courseId, setCourseId] = useState('');
  const [coachId, setCoachId] = useState('');
  const [date, setDate] = useState('');
  const [month, setMonth] = useState(yangonDate().slice(0, 7));
  const [time, setTime] = useState('');
  const [floor, setFloor] = useState<BookingFloor | null>(null);
  const [courtId, setCourtId] = useState('');
  const [zooming, setZooming] = useState(false);
  const catalog = useResource(useCallback(async (signal: AbortSignal) => {
    const [courses, day] = await Promise.all([api.getPrivateCourses({ signal }), api.getCourtAvailability(yangonDate(), { signal })]);
    return { courses: courses.filter(c => c.status === 'active'), courts: day.courts, today: day.today };
  }, [api]), user?.id ?? '', !!user);
  useFocusEffect(useCallback(() => {
    if (!profileCoachId || !profileCourseId || !catalog.data) return;
    const eligible = catalog.data.courses.find(c => c.id === profileCourseId && c.coaches.some(coach => coach.id === profileCoachId && coach.status === 'active' && coach.department === 'Badminton'));
    if (eligible) { setCourseId(eligible.id); setCoachId(profileCoachId); setTime(''); setFloor(null); setCourtId(''); setStep(2); }
    router.setParams({ profileCoachId: '', profileCourseId: '' });
  }, [profileCoachId, profileCourseId, catalog.data]));
  const course = catalog.data?.courses.find(c => c.id === courseId);
  const coaches = eligibleCoaches(course?.coaches ?? []);
  const coach = coaches.find(c => c.id === coachId);
  const courts = catalog.data?.courts ?? [];
  const courtKey = courts.map(c => c.id).join(',');
  const duration = course?.duration ?? 0;
  const availability = useCourtSchedule(api, courtKey, courseId, coachId, date, duration, user?.id ?? '', step >= 3 && !!course && !!coach && !!date && !!courtKey);
  const times = [...new Map((availability.data ?? []).flatMap(a => a.slots).map(s => [s.time, s])).values()].sort((a, b) => a.startMinute - b.startMinute);
  const availableCount = (value: string) => (availability.data ?? []).filter(a => a.slots.some(s => s.time === value && s.available)).length;
  const courtAvailability = Object.fromEntries(courts.map(c => {
    const a = availability.data?.find(a => a.courtId === c.id);
    const slot = a?.slots.find(s => s.time === time);
    return [c.id, { available: !!slot?.available, label: slot?.available ? 'Available' : slot?.reason ?? 'Unavailable' }];
  }));
  const floors = bookingFloors.filter(fl => courtsOnFloor(courts, fl).some(c => courtAvailability[c.id]?.available));
  const court = courts.find(c => c.id === courtId);
  const selectedAvailability = availability.data?.find(a => a.courtId === courtId);
  const selectedSlot = selectedAvailability?.slots.find(s => s.time === time && s.available);
  const ready = step === 0 ? !!course && !!coaches.length : step === 1 ? !!coach : step === 2 ? !!date && date >= (catalog.data?.today ?? yangonDate()) : step === 3 ? !!time && availableCount(time) > 0 : step === 4 ? !!floor && floors.includes(floor) : !!court && !!selectedSlot;
  const back = useCallback(() => { if (task.loading) return; task.setError(null); if (step > 0) { setStep(s => s - 1); setZooming(false); } else if (router.canGoBack()) router.back(); else router.replace('/(member)/home'); }, [step, task]);
  useStepBack(step, back);
  const send = () => void task.run(async () => {
    if (!course || !coach || !court || !selectedSlot || !selectedAvailability) return;
    const existing = await api.getPrivateCourseBookings();
    if (existing.some(b => b.coachId === coach.id && b.courtId === court.id && b.date === date && b.time === time && ['PENDING_COACH_CONFIRMATION','AWAITING_PAYMENT','CONFIRMED'].includes(b.status))) { router.replace('/(member)/courses'); return; }
    const latest = await api.getPrivateCourseAvailability({ courseId, coachId, courtId, date, durationMinutes: course.duration });
    if (!latest.slots.some(s => s.time === time && s.available)) { availability.retry(); setTime(''); setStep(3); throw new AuthError('bookingConflict', 'Your coach or court is no longer available. Choose another time.'); }
    if (latest.price !== selectedAvailability.price) { availability.retry(); throw new AuthError('bookingConflict', 'The price changed. Review the updated total before sending.'); }
    await api.requestPrivateCourse({ courseId, coachId, courtId, date, time, expectedPrice: latest.price });
    router.replace('/(member)/courses');
  });
  const enterFloor = useCallback(() => { setZooming(false); setStep(5); }, []);
  const next = () => { task.setError(null); if (!ready || zooming || task.loading) return; if (step === 6) send(); else if (step === 4) setZooming(true); else setStep(step + 1); };
  const selectedDate = date ? shortDate(date) : '';
  const selectionSummary = [
    course?.title ?? 'Select a package to continue',
    coach?.name ?? course?.title,
    date ? `${selectedDate} · ${coach?.name ?? ''}` : coach?.name,
    time ? `${selectedDate} · ${time}` : `${selectedDate} · ${coach?.name ?? ''}`,
    `${selectedDate} · ${time}`,
    court ? `${court.name} · ${floor}` : `${selectedDate} · ${time}`,
  ][step];
  return <MemberPage compact sectionLabel="" headerAccessory={<PrivateCourseHeader steps={steps} current={step} />} title={titles[step]} subtitle={instructions[step]} tab="Book" back onBack={back} scrollKey={step} footer={<View style={{ gap: 8 }}>
    {step === 6 ? <View style={s.total}><Text style={f.caption}>{course?.duration} min · Session total</Text><Text style={f.strong}>{money(selectedAvailability?.price ?? 0)}</Text></View> : <PrivateCourseSummary step={step} text={selectionSummary} />}
    <Notice error={task.error} />
    <PrivateCourseAction step={Math.min(step + 1, 6)} label={task.loading ? 'Sending request…' : zooming ? 'Opening courts…' : step === 6 ? 'Send coach request' : step === 5 ? 'Review session' : `Choose ${steps[step + 1]?.toLowerCase()}`} disabled={!ready || zooming} busy={task.loading} onPress={next} testID="private-next" />
  </View>}>
    <Notice loading={catalog.loading} error={catalog.error} onRetry={catalog.retry} />
    {step === 0 ? <>
      {catalog.data?.courses.map(c => <PackageChoice key={c.id} course={c} selected={courseId === c.id} imageUrl={c.imageUrl ? mediaUrl(c.imageUrl) : undefined} onSelect={() => {
        if (courseId === c.id) return;
        setCourseId(c.id); setCoachId(''); setTime(''); setFloor(null); setCourtId('');
      }} />)}
      {catalog.data && !catalog.data.courses.length ? <Text style={f.caption}>Private packages are currently unavailable. Please check again later.</Text> : null}
    </> : step === 1 ? <>
      {coaches.map(c => <CoachChoice key={c.id} coach={c} selected={coachId === c.id} imageUrl={c.imageUrl ? mediaUrl(c.imageUrl) : undefined} onSelect={() => {
        if (coachId === c.id) return;
        setCoachId(c.id); setTime(''); setFloor(null); setCourtId('');
      }} onProfile={() => router.push({ pathname: '/(member)/coach/[id]', params: { id: c.id, courseId } })} />)}
      {!coaches.length && !catalog.loading ? <Text style={f.caption}>No coaches are available for this package. Go back to choose another package.</Text> : null}
    </> : step === 2 ? <MonthCalendar appearance="booking" month={month} selected={date ? [date] : []} label="Private course dates" onPrevious={() => setMonth(shiftMonth(month, -1))} onNext={() => setMonth(shiftMonth(month, 1))} previousDisabled={month <= (catalog.data?.today ?? yangonDate()).slice(0, 7)} disabled={d => d < (catalog.data?.today ?? yangonDate())} onSelect={d => { setDate(d); setTime(''); setFloor(null); setCourtId(''); }} /> : step === 3 ? <>
      <Notice loading={availability.loading} error={availability.error} onRetry={availability.retry} />
      <TimePicker appearance="booking" compact options={times.map(t => ({ ...t, available: availableCount(t.time) > 0, detail: availableCount(t.time) ? `${availableCount(t.time)} courts available` : 'Unavailable' }))} selected={time ? [time] : []} testPrefix="private-time" onSelect={value => { if (value === time) return; setTime(value); setFloor(null); setCourtId(''); }} />
      {availability.data && !times.some(t => availableCount(t.time) > 0) ? <Text style={f.caption}>No training times are available. Go back to choose another date.</Text> : null}
    </> : step === 4 ? <>
      <Notice loading={availability.loading} error={availability.error} onRetry={availability.retry} />
      <FloorSelector floor={floor} zooming={zooming} availableFloors={floors} disabled={!availability.data || zooming} onSelect={fl => { setFloor(fl); setCourtId(''); }} onEntered={enterFloor} />
      {availability.data && !floors.length ? <Text style={f.caption}>No courts match this session. Go back to choose another time.</Text> : null}
    </> : step === 5 ? <>
      <Notice loading={availability.loading} error={availability.error} onRetry={availability.retry} />
      {floor ? <CourtPlan compact courts={courtsOnFloor(courts, floor)} floor={floor} selectedId={selectedSlot ? courtId : undefined} availability={courtAvailability} onSelect={c => setCourtId(c.id)} /> : null}
    </> : <>
      <View style={s.reviewCard}>
        <View style={s.reviewHeading}><Text style={s.reviewTitle}>{course?.title}</Text><LinkButton label="Edit" accessibilityLabel="Edit private session" onPress={() => { task.setError(null); setStep(0); }} /></View>
        <View style={s.reviewCoach}><View style={s.reviewIcon}><AuthIcon name="person" color={brand.accent} size={18} /></View><Text style={[f.caption, { flex: 1 }]}>With {coach?.name}</Text></View>
        <View style={s.reviewDate}><View style={s.reviewIcon}><AuthIcon name="calendar" color={brand.accent} size={18} /></View><View style={{ flex: 1, gap: 4 }}><Text style={f.strong}>{shortDate(date)}</Text><Text style={f.caption}>{time}</Text></View></View>
      </View>
      {court ? <ReviewLocationPreview slots={[{ courtId: court.id, date }]} courts={courts} /> : null}
      <Notice loading={availability.loading} error={availability.error} onRetry={availability.retry} />
    </>}
  </MemberPage>;
}
const s = StyleSheet.create({
  total: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  reviewCard: { padding: 20, borderRadius: 22, borderWidth: 1, borderColor: brand.border, backgroundColor: brand.surface, gap: 14 },
  reviewHeading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  reviewTitle: { flex: 1, fontSize: 17, lineHeight: 23, fontWeight: '600', color: brand.navy },
  reviewDate: { borderTopWidth: 1, borderColor: brand.border, paddingTop: 14, gap: 12, flexDirection: 'row', alignItems: 'center' },
  reviewCoach: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  reviewIcon: { width: 34, height: 34, borderRadius: 12, backgroundColor: brand.goldSoft, alignItems: 'center', justifyContent: 'center' },
});


export { mediaUrl } from '@/booking/media';
