import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/auth/auth-provider';
import { attendanceStart, shiftMonth, type AttendanceRecord } from '@/attendance/domain';
import { attendanceMarkers } from '@/attendance/calendar';
import { yangonDate } from '@/booking/private-course';
import { useResource } from '@/booking/use-resource';
import { brand } from '@/design/tokens';
import { LocalizedText as Text, LocalizedTextInput as TextInput, useLanguage } from '@/localization/provider';
import { SelectionPressable } from '../booking/selection-pressable';
import { MemberPage, Notice, shortDate } from '../member/ui';
import { AuthIcon } from '../auth/ui/auth-icon';
import { AttendanceLegend } from '../shared/attendance-legend';
import { ContextSurface } from '../shared/context-surface';
import { MonthCalendar } from '../shared/month-calendar';
import { QuietRow } from '../shared/quiet-ui';
import { AttendanceAction as Button, AttendanceDetailSheet, AttendanceStatusBadge, Fact } from './ui';

export function MemberAttendanceHistory() {
 const { api, user } = useAuth(), { t, language } = useLanguage(), today = yangonDate();
 const [month, setMonth] = useState(today.slice(0, 7)), [day, setDay] = useState(today);
 const [query, setQuery] = useState(''), [summary, setSummary] = useState(false);
 const [detail, setDetail] = useState<AttendanceRecord | null>(null);
 const resource = useResource(useCallback((signal: AbortSignal) => api.getAttendance(month, { signal }), [api, month]), `${user?.id}:${month}`, !!user);
 const rows = resource.data ?? [], activeDay = day.startsWith(month) ? day : month + '-01';
 const filtered = rows.filter(r => `${r.name} ${r.title} ${r.coach ?? ''} ${r.categoryCode ?? ''} ${r.status}`.toLowerCase().includes(query.trim().toLowerCase()));
 const visible = filtered.filter(r => r.date === activeDay).sort((x, y) => y.date.localeCompare(x.date) || attendanceStart(x.time) - attendanceStart(y.time));
 const attended = rows.filter(r => ['present', 'late'].includes(r.status)).length;
 const monthLabel = new Date(`${month}-01T12:00:00Z`).toLocaleDateString(language === 'my' ? 'my-MM' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'Asia/Yangon' });
 const resetToday = () => { setMonth(today.slice(0, 7)); setDay(today); setQuery(''); };
 return <MemberPage title="Check-in history." sectionLabel="" tab="Membership" back>
  <View style={s.toolbar}><Text style={s.caption}>Choose a day.</Text><Pressable accessibilityRole="button" onPress={resetToday} style={s.today}><AuthIcon name="calendar" size={16} color={brand.accent} /><Text style={s.link}>Today</Text></Pressable></View>
  <MonthCalendar month={month} selected={[activeDay]} markers={attendanceMarkers(filtered)} label="Attendance" onPrevious={() => setMonth(shiftMonth(month, -1))} onNext={() => setMonth(shiftMonth(month, 1))} onSelect={setDay} />
  <View style={s.search}><TextInput accessibilityLabel="Search attendance" placeholder="Search sessions or status" value={query} onChangeText={setQuery} placeholderTextColor={brand.muted} style={s.input} />{query ? <Pressable accessibilityRole="button" accessibilityLabel={t('Clear search')} onPress={() => setQuery('')} style={s.clear}><Text translate={false} style={s.arrow}>×</Text></Pressable> : null}</View>
  <Notice loading={resource.loading} error={resource.error} onRetry={resource.retry} />
  <View style={s.listHeading}><Text style={s.heading}>{shortDate(activeDay)}</Text>{resource.data ? <Pressable accessibilityRole="button" accessibilityLabel={`${t('Monthly summary')}, ${attended} ${t('attended')}`} onPress={() => setSummary(true)} style={s.summary}><Text style={s.summaryText}>{attended} <Text style={s.summaryText}>attended</Text></Text></Pressable> : null}</View>
  {visible.map(item => <SelectionPressable key={`${item.kind}:${item.id}`} testID={`attendance-row-${item.kind}-${item.id}`} accessibilityRole="button" accessibilityLabel={`${item.title}, ${shortDate(item.date)}, ${t(item.status === 'pending' ? 'Not recorded' : item.status)}, ${t('View details')}`} onPress={() => setDetail(item)} style={s.record}>
   <View style={s.recordHeading}><Text style={s.title}>{item.title}</Text><Text translate={false} style={s.arrow}>›</Text></View>
   <View style={s.recordFacts}><View style={{ flex: 1, minWidth: 130, gap: 3 }}><Text translate={false} style={s.date}>{shortDate(item.date)}</Text><Text style={s.caption}>{item.time}</Text></View><AttendanceStatusBadge status={item.status} /></View>
  </SelectionPressable>)}
  {resource.data && !visible.length ? <View style={s.empty}><Text style={s.title}>{query.trim() ? 'No matching sessions.' : 'No sessions on this day.'}</Text><Text style={s.caption}>{query.trim() ? 'Try another name or status.' : 'Your check-ins and course attendance appear here.'}</Text></View> : null}
  <Button icon="camera" label="Scan front desk QR" onPress={() => router.push('/(member)/check-in')} />
  <QuietRow title="My packages" icon="retail" onPress={() => router.push('/(member)/membership')} />
  <ContextSurface title="Monthly summary" icon="calendar" variant="profile" visible={summary} onClose={() => setSummary(false)}>
   <Text translate={false} style={s.heading}>{monthLabel}</Text><Fact label="Recorded sessions" value={String(rows.length)} /><Fact label="Attended" value={String(attended)} /><Fact label="Not recorded" value={String(rows.filter(r => r.status === 'pending').length)} /><AttendanceLegend />
  </ContextSurface>
  <AttendanceDetailSheet item={detail} onClose={() => setDetail(null)} premium />
 </MemberPage>;
}
const s = StyleSheet.create({
 toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
 today: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, borderRadius: 14, backgroundColor: brand.goldSoft },
 link: { fontSize: 13, fontWeight: '600', color: brand.accent },
 arrow: { fontSize: 24, lineHeight: 30, color: brand.muted },
 search: { flexDirection: 'row', borderWidth: 1, borderColor: brand.border, backgroundColor: brand.surface, borderRadius: 16 },
 input: { flex: 1, minWidth: 0, minHeight: 50, paddingHorizontal: 16, paddingVertical: 12, fontSize: 14, color: brand.navy },
 clear: { width: 44, justifyContent: 'center', alignItems: 'center' },
 listHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
 heading: { flex: 1, color: brand.navy, fontSize: 15, lineHeight: 23, fontWeight: '600' },
 summary: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 14, backgroundColor: brand.goldSoft },
 summaryText: { color: brand.accent, fontSize: 12, lineHeight: 18, fontWeight: '500' },
 record: { padding: 18, gap: 14, borderWidth: 1, borderColor: brand.border, borderRadius: 20 },
 recordHeading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
 title: { flex: 1, color: brand.navy, fontSize: 16, lineHeight: 23, fontWeight: '600' },
 recordFacts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
 date: { color: brand.navy, fontSize: 13, lineHeight: 20 },
 caption: { color: brand.muted, fontSize: 12, lineHeight: 19 },
 empty: { backgroundColor: brand.surface, borderRadius: 20, borderWidth: 1, borderColor: brand.border, padding: 20, gap: 8 },
});
