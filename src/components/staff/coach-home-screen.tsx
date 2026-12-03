import { LocalizedText as Text } from "@/localization/provider";
import { useCallback } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import { useAuth } from '@/auth/auth-provider';
import { usePendingActions } from '@/activity/provider';
import { useResource } from '@/booking/use-resource';
import { yangonDate } from '@/booking/private-course';
import { sessionHasEnded } from '@/coach/domain';
import { attendanceStart } from '@/attendance/domain';
import { Button, Notice } from '../member/ui';
import { QuietRow } from '../shared/quiet-ui';
import { Empty, SessionCard, StaffPage } from './ui';
import { a } from '../attendance/ui';
export function CoachHomeScreen() {
 const { api, user } = useAuth(), pending = usePendingActions(), today = yangonDate();
 const resource = useResource(useCallback((signal: AbortSignal) => api.getCoachCalendar(today, today, { signal }), [api, today]), `${user?.id}:${today}`);
 const todayRows = (resource.data?.bookings ?? []).filter(b => !['CANCELLED','COACH_DECLINED','EXPIRED'].includes(b.status.toUpperCase())).sort((a, b) => attendanceStart(a.time) - attendanceStart(b.time));
 const next = todayRows.find(b => !sessionHasEnded(b.date, b.time));
 const requests = pending.data?.bookings.filter(b => b.status === 'PENDING_COACH_CONFIRMATION').length ?? 0, replacements = pending.data?.replacements.filter(r => r.status === 'PENDING').length ?? 0;
 return <StaffPage title={`Hello, ${user?.name.split(' ')[0] ?? 'Coach'}.`} active="overview">
  <Notice loading={resource.loading} error={resource.error} onRetry={resource.retry} />
  {next ? <View style={{ gap: 10 }}><Text style={a.kicker}>NEXT SESSION</Text><SessionCard item={next} /></View> : resource.data ? <Empty title="No more sessions today." body="Open your calendar to see what’s next." /> : null}
  <Notice loading={pending.loading} error={pending.error} onRetry={pending.retry} />
  {requests > 0 ? <QuietRow title={`${requests} new booking requests`} subtitle="Review your assigned sessions" onPress={() => router.push('/(staff)/bookings')} /> : null}
  {replacements > 0 ? <QuietRow title={`${replacements} replacement proposals`} subtitle="Your decision is needed" onPress={() => router.push({ pathname: '/(staff)/bookings', params: { section: 'replacements' } })} /> : null}
  {todayRows.filter(b => b.id !== next?.id).length ? <><Text style={a.title}>Today’s other sessions</Text>{todayRows.filter(b => b.id !== next?.id).map(b => <SessionCard key={b.id} item={b} />)}</> : null}
  <Button label="Open calendar" onPress={() => router.push('/(staff)/calendar')} /><Button secondary label="Assigned customers" onPress={() => router.push('/(staff)/customers')} />
 </StaffPage>;
}
