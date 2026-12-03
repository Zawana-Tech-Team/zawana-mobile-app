import { LocalizedTextInput as TextInput } from "@/localization/provider";
import { MonthCalendar } from "../shared/month-calendar";
import { DetailSheet, QuietRow, Reveal } from "../shared/quiet-ui";
import { shiftMonth } from "@/attendance/domain";
import { ReplacementRequests } from "./replacement-requests";
import { usePendingActions } from "@/activity/provider";
import { useCallback, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';

import { useAuth } from '@/auth/auth-provider';
import { useResource } from '@/booking/use-resource';
import { yangonDate } from '@/booking/private-course';
import { Segments } from '../shared/controls';
import { Button, Notice } from '../member/ui';
import { Empty, PageMore, SessionCard, StaffPage, w } from './ui';
export function CoachingScreen() {
 const pending = usePendingActions(), { section: initial } = useLocalSearchParams<{ section?: string }>();
 const [section, setSection] = useState(initial === 'replacements' ? 'replacements' : 'bookings');
 const { api, user } = useAuth(), [tab, setTab] = useState('requests'), [query, setQuery] = useState(''), [limit, setLimit] = useState(20);
 const resource = useResource(useCallback((signal: AbortSignal) => api.getStaffBookings({ signal }), [api]), user?.id ?? '', user?.role === 'coach');
 const [dateFilter, setDateFilter] = useState(''), [choosingDate, setChoosingDate] = useState(false), [month, setMonth] = useState(yangonDate().slice(0, 7));
 const rows = (resource.data ?? []).filter(b => (!dateFilter || b.date === dateFilter) && (tab === 'requests' ? b.status === 'PENDING_COACH_CONFIRMATION' : tab === 'upcoming' ? ['CONFIRMED', 'AWAITING_PAYMENT'].includes(b.status) && b.date >= yangonDate() : b.status !== 'PENDING_COACH_CONFIRMATION' && (!['CONFIRMED', 'AWAITING_PAYMENT'].includes(b.status) || b.date < yangonDate())) && `${b.user.name} ${b.title} ${b.code} ${b.date}`.toLowerCase().includes(query.trim().toLowerCase()));
 return <StaffPage title="Your bookings." active="bookings">
  <Segments label="Coach booking sections" value={section} onChange={setSection} options={[{ value: "bookings", label: "Bookings & Requests" }, { value: "replacements", label: `Replacement Requests${pending.data?.replacements.filter(r => r.status === "PENDING").length ? ` +${pending.data.replacements.filter(r => r.status === "PENDING").length}` : ""}` }]} />
  {section === "replacements" ? <ReplacementRequests /> : <>
  <Segments label="Coach booking status" value={tab} onChange={v => { setTab(v); setLimit(20); }} options={[{ value: 'requests', label: 'Requests' }, { value: 'upcoming', label: 'Upcoming' }, { value: 'history', label: 'History' }]} />
  <TextInput accessibilityLabel="Search bookings" placeholder="Search member or session" value={query} onChangeText={v => { setQuery(v); setLimit(20); }} style={w.search} />
  <QuietRow title={dateFilter ? `Date · ${dateFilter}` : 'Filter by date'} onPress={() => setChoosingDate(true)} />
  {dateFilter ? <Button secondary label="Clear date filter" onPress={() => { setDateFilter(''); setLimit(20); }} /> : null}
  <DetailSheet title="Filter booking date" visible={choosingDate} onClose={() => setChoosingDate(false)}><MonthCalendar month={month} selected={dateFilter ? [dateFilter] : []} label="Booking filter date" onPrevious={() => setMonth(shiftMonth(month, -1))} onNext={() => setMonth(shiftMonth(month, 1))} onSelect={d => { setDateFilter(d); setLimit(20); setChoosingDate(false); }} /></DetailSheet>
  <Notice loading={resource.loading} error={resource.error} onRetry={resource.retry} />
  <Reveal key={tab}>{rows.slice(0, limit).map(b => <SessionCard key={b.id} item={b} />)}{resource.data && !rows.length ? <Empty title={tab === 'requests' ? 'All requests reviewed.' : 'No sessions in this view.'} body="Your assigned badminton coaching sessions appear here." /> : null}</Reveal>
  <PageMore shown={limit} total={rows.length} onMore={() => setLimit(v => v + 20)} />
  </>}
 </StaffPage>;
}
