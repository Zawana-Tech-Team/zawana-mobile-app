import { LocalizedText as Text } from '@/localization/provider';
import { attendanceStart } from '@/attendance/domain';
import { memberBookingHref } from '@/booking/member-navigation';
import { router } from 'expo-router';
import { useState } from 'react';
import { useFormTask } from '@/hooks/use-form-task';
import { ContextSurface } from '../shared/context-surface';
import { StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import type { AppUser, DashboardBooking, MemberDashboard } from '@/auth/types';
import { usePendingActions } from '@/activity/provider';
import { dashboardEnrollments, eligibleEnrollments } from '@/membership/domain';
import { yangonDate } from '@/booking/private-course';
import { brand } from '@/design/tokens';
import { AuthIcon, type AuthIconName } from '../auth/ui/auth-icon';
import { SelectionPressable } from '../booking/selection-pressable';
import { BalanceRing, QuietRow } from '../shared/quiet-ui';
import { Button, MemberPage, Notice, money, shortDate, s } from '../member/ui';

export type MemberHomeScreenProps = {
  user: AppUser; dashboard: MemberDashboard | null; loading: boolean; error?: string | null; onRetry: () => void; onSignOut: () => void;
  onPay?: (bookingId: string) => Promise<unknown>; onProfile?: () => void; onBook?: () => void; onServices?: () => void; onMembership?: () => void; onPrivateCourse?: () => void; onActivity?: () => void; showNavigation?: boolean;
};

function QuickAction({ label, icon, onPress }: { label: string; icon: AuthIconName; onPress: () => void }) {
  return <SelectionPressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={h.quickAction}>
    <View style={h.quickIcon}><AuthIcon name={icon} size={23} color={brand.navy} /></View>
    <Text style={h.quickLabel}>{label}</Text><AuthIcon name="arrow" size={16} color={brand.muted} />
  </SelectionPressable>;
}

export function MemberHomeScreen({ user, dashboard, loading, error, onRetry, onPay, onBook, onMembership, onPrivateCourse }: MemberHomeScreenProps) {
  const [selectedPayment, setSelectedPayment] = useState<DashboardBooking | null>(null), task = useFormTask();
  const openBooking = (booking: DashboardBooking) => {
    if (onPay && booking.kind !== 'court' && booking.paymentStatus === 'pending' && ['AWAITING_PAYMENT', 'CONFIRMED'].includes(booking.status.toUpperCase())) { task.setError(null); setSelectedPayment(booking); }
    else router.push(memberBookingHref(booking));
  };
  const firstName = user.name.trim().split(/\s+/)[0] || 'Member';
  const pending = usePendingActions();
  const today = yangonDate();
  const upcoming = [...(dashboard?.upcomingBookings ?? [])].filter(b => b.userId === user.id && b.date.slice(0, 10) >= today && !['CANCELLED', 'COMPLETED', 'REJECTED'].includes(b.status.toUpperCase())).sort((a, b) => a.date.localeCompare(b.date) || attendanceStart(a.time) - attendanceStart(b.time));
  const next = upcoming[0];
  const enrollments = eligibleEnrollments(dashboardEnrollments(dashboard), today);
  const payment = upcoming.find(b => b.paymentStatus === 'pending');
  return <MemberPage title={`Hello, ${firstName}.`} sectionLabel="YOUR CLUB. YOUR GAME." tab="Home">
    <Notice loading={loading} error={error} onRetry={onRetry} />
    <View style={h.hero}>
      <View pointerEvents="none" accessible={false} style={h.court}>
        <Svg width="100%" height="100%" viewBox="0 0 210 240"><Rect x="15" y="15" width="180" height="210" rx="2" fill="none" stroke="#DEAF4670" strokeWidth="2" /><Path d="M30 15V225 M180 15V225 M15 75H195 M15 165H195 M105 15V75 M105 165V225" fill="none" stroke="#DEAF4670" strokeWidth="1.5" /><Path d="M5 120H205" stroke="#DEAF46" strokeWidth="3" /></Svg>
      </View>
      <Text style={h.overline}>THE COURT IS CALLING</Text>
      <Text style={h.heroTitle}>{'More play.\nYour way.'}</Text>
      <Text style={h.heroBody}>A little time. A better game.</Text>
      <Button testID="home-book-court" label="Book Court" onPress={onBook ?? (() => router.push('/(member)/book'))} />
    </View>
    <View style={h.actions}>
      <QuickAction label="Private Course" icon="badminton" onPress={onPrivateCourse ?? (() => router.push('/(member)/private-course'))} />
      <QuickAction label="Scan Check-in" icon="camera" onPress={() => router.push('/(member)/check-in')} />
    </View>
    <Notice error={pending.error} onRetry={pending.retry} />
    {pending.count > 0 ? <QuietRow title={`${pending.count} requests need your response`} subtitle="Review your affected bookings" icon="calendar" onPress={() => router.push({ pathname: '/(member)/bookings', params: { section: 'requests' } })} /> : null}
    {next ? <View style={h.section}><Text style={h.sectionLabel}>UP NEXT</Text><SelectionPressable testID="home-next-booking" accessibilityRole="button" accessibilityLabel={`View booking, ${next.title}, ${shortDate(next.date)}, ${next.time}`} onPress={() => openBooking(next)} style={h.booking}>
      <View style={h.date}><AuthIcon name="calendar" size={24} color={brand.accent} /><Text style={h.dateLabel}>{next.date.slice(8, 10)}</Text></View>
      <View style={h.details}><Text style={s.strong}>{next.title}</Text><Text style={s.caption}>{shortDate(next.date)} · {next.time}</Text><Text style={s.caption}>{next.court ? `${next.court.name} · ${next.court.surface}` : next.location}</Text>{next.paymentStatus === 'pending' ? <Text style={h.payment}>Payment pending · {money(next.price)}</Text> : null}</View>
      <AuthIcon name="arrow" size={18} color={brand.muted} />
    </SelectionPressable></View> : dashboard ? <View style={h.empty}><AuthIcon name="calendar" size={22} color={brand.muted} /><View style={h.details}><Text style={s.strong}>Your next game starts here.</Text><Text style={s.caption}>Your upcoming booking will appear here.</Text></View></View> : null}
    {enrollments.length > 0 ? <View style={h.section} testID="home-memberships"><Text accessibilityRole="header" style={h.sectionLabel}>YOUR MEMBERSHIPS</Text>{enrollments.map(enrollment => <QuietRow key={enrollment.id} testID={`home-membership-${enrollment.id}`} title={enrollment.packageName} subtitle={`Valid until ${shortDate(enrollment.expiryDate)}`} trailing={<BalanceRing remaining={enrollment.sessionsRemaining} total={enrollment.sessionsTotal} />} onPress={onMembership ?? (() => router.push({ pathname: '/(member)/membership', params: { enrollmentId: enrollment.id } }))} />)}</View> : null}
    {payment && payment.id !== next?.id ? <QuietRow title={`Payment pending · ${money(payment.price)}`} subtitle={`${payment.title} · ${shortDate(payment.date)}`} icon="retail" onPress={() => openBooking(payment)} /> : null}
    <ContextSurface title="Review payment" icon="retail" variant="profile" visible={!!selectedPayment} busy={task.loading} onClose={() => setSelectedPayment(null)} footer={<Button label="Confirm simulated payment" busy={task.loading} onPress={() => void task.run(async () => { if (!selectedPayment || !onPay) return; await onPay(selectedPayment.id); setSelectedPayment(null); onRetry(); })} />}>
      {selectedPayment ? <><Text style={s.strong}>{selectedPayment.title}</Text><Text style={s.body}>{shortDate(selectedPayment.date)} · {selectedPayment.time}</Text><Text style={s.strong}>{money(selectedPayment.price)}</Text><Text style={s.caption}>This records a manual/simulated payment. No external charge is made.</Text></> : null}
      <Notice error={task.error} />
    </ContextSurface>
  </MemberPage>;
}

const h = StyleSheet.create({
  hero: { backgroundColor: brand.navy, borderRadius: 24, padding: 22, gap: 16, overflow: 'hidden' },
  court: { position: 'absolute', width: 185, height: 225, right: -40, top: -18, transform: [{ rotate: '24deg' }], opacity: 0.5 },
  overline: { color: brand.gold, fontSize: 10, letterSpacing: 2, fontWeight: '700', paddingRight: 30 },
  heroTitle: { color: '#FFFDF7', fontSize: 36, lineHeight: 42, fontWeight: '600', letterSpacing: -1.2 },
  heroBody: { color: '#D2D2C7', fontSize: 13, lineHeight: 20, marginBottom: 4 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  quickAction: { flex: 1, flexBasis: 140, flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: brand.surface, padding: 14, minHeight: 78, borderRadius: 18, borderWidth: 1, borderColor: brand.border },
  quickIcon: { minHeight: 32, justifyContent: 'center' },
  quickLabel: { flex: 1, color: brand.navy, fontSize: 13, lineHeight: 19, fontWeight: '600' },
  section: { gap: 10, marginTop: 8 },
  sectionLabel: { color: brand.muted, fontSize: 10, fontWeight: '700', letterSpacing: 1.8 },
  booking: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, backgroundColor: brand.surface, borderWidth: 1, borderColor: brand.border, borderRadius: 20 },
  date: { width: 48, paddingVertical: 10, gap: 5, alignItems: 'center', backgroundColor: brand.goldSoft, borderRadius: 14 },
  dateLabel: { color: brand.accent, fontWeight: '700', fontSize: 17 },
  details: { flex: 1, gap: 4 },
  payment: { color: brand.accent, fontSize: 12, lineHeight: 18, fontWeight: '600' },
  empty: { flexDirection: 'row', gap: 14, alignItems: 'center', paddingVertical: 16 },
});
