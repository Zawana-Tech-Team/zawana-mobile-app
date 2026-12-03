import { LocalizedTextInput as TextInput, LocalizedText as Text, useLanguage } from '@/localization/provider';
import { ActivityRequests, ActivityRefunds } from '../member/activity-panels';
import { MemberPaymentsScreen } from '../member/payments-screen';
import { useCallback, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useAuth } from '@/auth/auth-provider';
import { useBooking } from '@/booking/provider';
import { bookingGroup, dateLabel, money } from '@/booking/domain';
import { courseStatus } from '@/booking/private-course';
import { attendanceStart } from '@/attendance/domain';
import { useResource } from '@/booking/use-resource';
import { brand } from '@/design/tokens';
import { Button, MemberPage, Notice } from '../member/ui';
import { AuthIcon } from '../auth/ui/auth-icon';
import { ActivitySections, BookingFilters, FilterIcon, type ActivityOption } from './activity-filters';

const sections: ActivityOption[] = [
  { value: 'bookings', label: 'Bookings', icon: 'calendar' },
  { value: 'requests', label: 'Requests', icon: 'bell' },
  { value: 'refunds', label: 'Refunds', icon: 'back' },
  { value: 'payments', label: 'Payments', icon: 'retail' },
];
const periods: ActivityOption[] = [
  { value: 'upcoming', label: 'Upcoming', icon: 'calendar' },
  { value: 'past', label: 'Past bookings', icon: 'calendar' },
  { value: 'cancelled', label: 'Cancelled', icon: 'calendar' },
];
const kinds: ActivityOption[] = [
  { value: 'all', label: 'All types', icon: 'calendar' },
  { value: 'court', label: 'Court Rental', icon: 'badminton' },
  { value: 'private_course', label: 'Private Course', icon: 'person' },
  { value: 'class', label: 'Weekly classes', icon: 'calendar' },
];

export function BookingsScreen() {
  const { api, user } = useAuth(), booking = useBooking(), { t } = useLanguage();
  const { section: initialSection } = useLocalSearchParams<{ section?: string }>();
  const [section, setSection] = useState(initialSection === 'requests' ? 'requests' : 'bookings');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [kind, setKind] = useState('all'), [period, setPeriod] = useState('upcoming'), [query, setQuery] = useState(''), [limit, setLimit] = useState(20);
  const resource = useResource(useCallback(async (signal: AbortSignal) => {
    const [courts, courses, dashboard] = await Promise.all([api.getCourtBookings({ signal }), api.getPrivateCourseBookings({ signal }), api.getMemberDashboard(undefined, { signal })]);
    return [...courts.filter(b => b.kind === 'court'), ...courses, ...dashboard.bookings.filter(b => b.kind === 'class')];
  }, [api]), `${user?.id}:${booking.revision}`, !!user);
  const all = resource.data ?? [];
  const rows = all.filter(b => (kind === 'all' || b.kind === kind) && bookingGroup(b) === period && `${b.title} ${b.code} ${b.date} ${b.time} ${b.court?.name ?? ''}`.toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) => (period === 'upcoming' ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)) || attendanceStart(a.time) - attendanceStart(b.time));
  const grouped = [...new Set(rows.slice(0, limit).map(b => b.date))];
  const statusTitle = period === 'upcoming' ? 'Upcoming bookings' : period === 'past' ? 'Past bookings' : 'Cancelled bookings';
  const filtered = period !== 'upcoming' || kind !== 'all';
  return <MemberPage title="Activity." sectionLabel="" tab="Activity">
    <ActivitySections value={section} options={sections} onChange={setSection} />
    {section === 'requests' ? <ActivityRequests /> : section === 'refunds' ? <ActivityRefunds /> : section === 'payments' ? <MemberPaymentsScreen embedded /> : <>
      <View style={s.searchRow}>
        <View accessible={false}><Svg width={19} height={19} viewBox="0 0 24 24" fill="none" stroke={brand.muted} strokeWidth={1.6} {...(Platform.OS === 'web' ? { 'aria-hidden': true as const } : { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const })}><Circle cx="10.5" cy="10.5" r="6.5" /><Path d="m16 16 4.5 4.5" /></Svg></View>
        <TextInput accessibilityLabel="Search booking history" placeholder="Court, course, date or reference" placeholderTextColor={brand.muted} value={query} onChangeText={value => { setQuery(value); setLimit(20); }} style={s.search} autoCorrect={false} />
        {query ? <Pressable accessibilityRole="button" accessibilityLabel={t('Clear search')} onPress={() => { setQuery(''); setLimit(20); }} style={s.clear}><Text translate={false} style={s.clearGlyph}>×</Text></Pressable> : null}
      </View>
      <View style={s.resultsHeader}>
        <View style={s.resultsCopy}>
          <Text accessibilityRole="header" style={s.resultsTitle}>{statusTitle}</Text>
          <View style={s.resultsMeta}><Text style={s.resultCount}>{kinds.find(option => option.value === kind)?.label}</Text>{resource.data ? <><Text translate={false} style={s.resultCount}>·</Text><Text translate={false} style={s.resultCount}>{rows.length} {t(rows.length === 1 ? 'booking' : 'bookings')}</Text></> : null}</View>
        </View>
        <Pressable testID="activity-open-filters" accessibilityRole="button" accessibilityLabel={t('Filter bookings')} accessibilityState={{ expanded: filtersOpen }} onPress={() => setFiltersOpen(true)} style={s.filterButton}><FilterIcon /><Text style={s.filterLabel}>Filters</Text>{filtered ? <View style={s.filterDot} /> : null}</Pressable>
      </View>
      {filtersOpen ? <BookingFilters period={period} kind={kind} periods={periods} kinds={kinds} onClose={() => setFiltersOpen(false)} onApply={(nextPeriod, nextKind) => { setPeriod(nextPeriod); setKind(nextKind); setLimit(20); setFiltersOpen(false); }} /> : null}
      <Notice loading={resource.loading} error={resource.error} onRetry={resource.retry} />
      {grouped.map(date => <View key={date} style={s.group}>
        <Text accessibilityRole="header" style={s.groupLabel}>{dateLabel(date).toUpperCase()}</Text>
        {rows.slice(0, limit).filter(b => b.date === date).map(b => <View key={b.id} style={s.ticket} testID={`booking-row-${b.id}`}>
          <View style={s.top}>
            <View style={s.date}><Text style={s.month}>{new Date(b.date + 'T12:00:00Z').toLocaleDateString('en-GB', { month: 'short', timeZone: 'Asia/Yangon' })}</Text><Text style={s.day}>{Number(b.date.slice(-2))}</Text></View>
            <View style={s.ticketCopy}><Text style={s.category}>{b.kind === 'court' ? 'Court Rental' : b.kind === 'class' ? 'Weekly classes' : 'Private Course'}</Text><Text style={s.ticketTitle}>{b.title}</Text><Text style={s.caption}>{b.time}</Text>{b.court ? <Text style={s.caption}>{b.court.name} · {b.court.surface}</Text> : null}</View>
          </View>
          <View style={[s.status, bookingGroup(b) === 'cancelled' && s.cancelled]}><Text style={s.statusText}>{courseStatus(b.status)}</Text></View>
          {'paymentExpiresAt' in b && b.paymentExpiresAt && b.status === 'AWAITING_PAYMENT' ? <Text style={s.paymentDeadline}>Pay by {new Date(b.paymentExpiresAt).toLocaleString('en-GB', { timeZone: 'Asia/Yangon' })}</Text> : null}
          <View style={s.ticketFooter}>
            <View style={s.ticketCopy}><Text style={s.price}>{money(b.price)}</Text><Text style={s.caption}>{b.paymentStatus === 'paid' ? 'Paid' : b.paymentStatus === 'refunded' ? 'Refunded' : 'Payment pending'}</Text></View>
            <Pressable accessibilityRole="button" onPress={() => b.kind === 'court' ? router.push({ pathname: '/(member)/bookings/[id]', params: { id: b.id } }) : b.kind === 'class' ? router.push('/(member)/attendance') : router.push({ pathname: '/(member)/courses', params: { id: b.id } })} style={s.details}>
              <Text style={s.detailsLabel}>{b.kind === 'class' ? 'View attendance' : 'View Details'}</Text><AuthIcon name="arrow" size={16} color={brand.accent} />
            </Pressable>
          </View>
          <Text selectable style={s.reference}>{b.code}</Text>
        </View>)}
      </View>)}
      {resource.data && !rows.length ? <View style={s.empty}><View style={s.emptyIcon}><AuthIcon name="calendar" size={25} color={brand.accent} /></View><Text style={s.emptyTitle}>{query ? 'No matching bookings.' : 'No bookings in this view.'}</Text><Text style={s.emptyBody}>Choose another view or plan your next session.</Text></View> : null}
      {rows.length > limit ? <Button secondary label="Load more bookings" onPress={() => setLimit(value => value + 20)} /> : null}
      <Pressable accessibilityRole="button" accessibilityLabel={t('Refresh bookings')} onPress={resource.retry} style={s.refresh} testID="activity-refresh"><Text translate={false} style={s.refreshGlyph}>↻</Text><Text style={s.refreshLabel}>Refresh bookings</Text></Pressable>
      <View style={s.actions}><Button label="Rent a court" onPress={() => router.push('/(member)/book')} /><Button secondary label="Private Course" onPress={() => router.push('/(member)/private-course')} /></View>
    </>}
  </MemberPage>;
}

const s = StyleSheet.create({
  resultsHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 }, resultsCopy: { flex: 1, gap: 5 }, resultsTitle: { color: brand.navy, fontSize: 20, lineHeight: 27, fontWeight: '600', letterSpacing: -0.4 }, resultsMeta: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 6, rowGap: 3 }, resultCount: { color: brand.muted, fontSize: 12, lineHeight: 18 },
  filterButton: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44, borderRadius: 13, paddingHorizontal: 12, borderWidth: 1, borderColor: brand.border, backgroundColor: brand.surface }, filterLabel: { color: brand.navy, fontSize: 12, fontWeight: '600', lineHeight: 18 }, filterDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: brand.accent },
  refresh: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', minHeight: 44, gap: 8 }, refreshGlyph: { color: brand.muted, fontSize: 20, lineHeight: 26 }, refreshLabel: { color: brand.muted, fontSize: 12, lineHeight: 18 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderWidth: 1, borderColor: brand.border, borderRadius: 15, backgroundColor: brand.surface, minHeight: 50 }, search: { flex: 1, minWidth: 0, paddingVertical: 14, color: brand.navy, fontSize: 13, lineHeight: 20 }, clear: { width: 36, minHeight: 44, alignItems: 'center', justifyContent: 'center' }, clearGlyph: { color: brand.muted, fontSize: 23 },
  group: { gap: 10, marginTop: 8 }, groupLabel: { color: brand.muted, fontSize: 10, lineHeight: 17, fontWeight: '600', letterSpacing: 1.3 },
  ticket: { padding: 16, gap: 12, borderWidth: 1, borderColor: brand.border, borderRadius: 20, backgroundColor: brand.surface }, top: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' }, ticketCopy: { flex: 1, gap: 4 },
  date: { width: 48, borderRadius: 14, paddingVertical: 10, alignItems: 'center', gap: 1, backgroundColor: brand.goldSoft }, month: { fontSize: 9, lineHeight: 14, textTransform: 'uppercase', color: brand.accent, fontWeight: '700' }, day: { fontSize: 25, lineHeight: 30, fontWeight: '600', color: brand.navy },
  category: { color: brand.accent, fontSize: 10, lineHeight: 16, fontWeight: '600' }, ticketTitle: { color: brand.navy, fontSize: 17, lineHeight: 23, fontWeight: '600' }, caption: { color: brand.muted, fontSize: 12, lineHeight: 18 },
  status: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 9, backgroundColor: '#EEEBE3' }, cancelled: { backgroundColor: '#F7E9E5' }, statusText: { fontSize: 11, lineHeight: 17, fontWeight: '600', color: brand.navy }, paymentDeadline: { color: brand.accent, fontSize: 12, lineHeight: 19 },
  ticketFooter: { flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderColor: brand.border, paddingTop: 10 }, price: { color: brand.navy, fontSize: 15, lineHeight: 22, fontWeight: '600' }, details: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 7, minHeight: 44, flexShrink: 1 }, detailsLabel: { color: brand.accent, fontSize: 12, lineHeight: 18, fontWeight: '600', flexShrink: 1 }, reference: { color: brand.muted, fontSize: 10, lineHeight: 16 },
  empty: { padding: 22, gap: 10, alignItems: 'center' }, emptyIcon: { width: 50, height: 50, borderRadius: 17, backgroundColor: brand.goldSoft, alignItems: 'center', justifyContent: 'center' }, emptyTitle: { color: brand.navy, fontSize: 17, lineHeight: 24, fontWeight: '600', textAlign: 'center' }, emptyBody: { color: brand.muted, fontSize: 12, lineHeight: 19, textAlign: 'center' }, actions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
});
