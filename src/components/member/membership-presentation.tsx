import { Image } from 'expo-image';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import type { DashboardEnrollment, DashboardPackage, JsonValue } from '@/auth/types';
import { mediaUrl } from '@/booking/media';
import { brand } from '@/design/tokens';
import { LocalizedText as Text, useLanguage } from '@/localization/provider';
import { SelectionPressable } from '../booking/selection-pressable';
import { money, shortDate } from './ui';

const decorative = Platform.OS === 'web' ? { 'aria-hidden': true as const } : { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const };

export function MembershipTabs({ value, onChange }: { value: string; onChange: (value: string) => void }) {
 const { t } = useLanguage();
 return <View accessibilityRole="tablist" accessibilityLabel={t('Package sections')} style={{ flexDirection: 'row', padding: 4, gap: 4, borderRadius: 18, backgroundColor: '#EEEBE3' }}>{[{ value: 'packages', label: 'Active Packages' }, { value: 'explore', label: 'Package Store' }].map(option => <SelectionPressable key={option.value} accessibilityRole="tab" accessibilityState={{ selected: value === option.value }} aria-selected={value === option.value} onPress={() => onChange(option.value)} restColor={value === option.value ? brand.navy : '#EEEBE3'} style={{ flex: 1, minHeight: 48, borderRadius: 14, justifyContent: 'center', alignItems: 'center', padding: 10 }}><Text style={{ fontSize: 12, lineHeight: 18, textAlign: 'center', fontWeight: '600', color: value === option.value ? '#FFFFFF' : brand.muted }}>{option.label}</Text></SelectionPressable>)}</View>;
}

export function SessionBalance({ remaining, total }: { remaining: number; total: number }) {
 const { t } = useLanguage();
 const length = 2 * Math.PI * 43, fraction = Math.max(0, Math.min(1, total > 0 ? remaining / total : 0));
 return <View accessible accessibilityLabel={`${remaining} ${t('of')} ${total} ${t('sessions remaining')}`} style={s.balance}>
  <Svg {...decorative} width={102} height={102} style={StyleSheet.absoluteFill}><Circle cx={51} cy={51} r={43} fill="none" stroke="#FFFFFF24" strokeWidth={5} /><Circle cx={51} cy={51} r={43} fill="none" stroke={brand.gold} strokeWidth={5} strokeDasharray={`${fraction * length} ${length}`} strokeLinecap="round" transform="rotate(-90 51 51)" /></Svg>
  <Text translate={false} style={s.balanceNumber}>{remaining}</Text><Text style={s.balanceLabel}>sessions left</Text>
 </View>;
}

export function PassVisual({ enrollment, showArrow = false }: { enrollment: DashboardEnrollment; showArrow?: boolean }) {
 return <View style={s.pass}>
  <View style={s.passTop}><Text style={s.passBrand}>ZAWANA</Text><Text style={s.active}>Active</Text></View>
  <View style={s.passBody}><View style={{ flexGrow: 1, flexBasis: 160, minWidth: 160, gap: 8 }}><Text style={s.passTitle}>{enrollment.packageName}</Text><Text style={s.passMuted}>{enrollment.sessionsTotal} <Text style={s.passMuted}>total sessions</Text></Text></View><SessionBalance remaining={enrollment.sessionsRemaining} total={enrollment.sessionsTotal} /></View>
  <View style={s.passBottom}><View style={{ flex: 1, gap: 4 }}><Text style={s.passMuted}>Valid until</Text><Text translate={false} style={s.passDate}>{shortDate(enrollment.expiryDate)}</Text></View>{showArrow ? <Text translate={false} style={{ color: brand.gold, fontSize: 24 }}>↗</Text> : null}</View>
 </View>;
}

export function ActivePass({ enrollment, onPress }: { enrollment: DashboardEnrollment; onPress: () => void }) {
 const { t } = useLanguage();
 return <SelectionPressable testID={`package-pass-${enrollment.id}`} accessibilityRole="button" accessibilityLabel={`${enrollment.packageName}, ${enrollment.sessionsRemaining} ${t('sessions left')}, ${t('Valid until')} ${shortDate(enrollment.expiryDate)}, ${t('View details')}`} onPress={onPress} style={s.compactPass}>
  <View style={s.compactHeading}><Text style={s.compactTitle}>{enrollment.packageName}</Text><Text translate={false} style={s.compactArrow}>›</Text></View>
  <View style={s.compactFacts}>
   <View style={s.compactBalance}><Text translate={false} style={s.compactNumber}>{enrollment.sessionsRemaining}</Text><Text style={s.caption}>sessions left</Text></View>
   <View style={{ gap: 3 }}><Text style={s.compactExpiryLabel}>Valid until</Text><Text translate={false} style={s.compactExpiry}>{shortDate(enrollment.expiryDate)}</Text></View>
  </View>
 </SelectionPressable>;
}

export function PackageArtwork() {
 return <View style={s.art}><Svg {...decorative} width={56} height={56} viewBox="0 0 56 56"><Rect x={9} y={6} width={38} height={44} rx={9} stroke={brand.accent} strokeWidth={1.4} fill="none" /><Path d="M16 18H40M16 38H40M28 18V38M16 28H40" stroke={brand.accent} strokeWidth={1.1} fill="none" /><Circle cx={39} cy={43} r={5} fill={brand.gold} /></Svg></View>;
}

export function StoreCard({ pkg, onPress }: { pkg: DashboardPackage; onPress: () => void }) {
 const { t } = useLanguage();
 return <SelectionPressable testID={`package-store-${pkg.id}`} accessibilityRole="button" accessibilityLabel={`${pkg.title}, ${money(pkg.price)}, ${t('View details')}`} onPress={onPress} style={s.store}>
  {pkg.imageUrl ? <Image source={{ uri: mediaUrl(pkg.imageUrl) }} contentFit="cover" style={s.storeImage} /> : null}
  <View style={s.storeHeading}><View style={{ flex: 1, gap: 6 }}>{pkg.category ? <Text style={s.eyebrow}>{pkg.category.name}</Text> : null}<Text style={s.title}>{pkg.title}</Text></View><PackageArtwork /></View>
  <PackageStats sessions={pkg.sessions} validity={pkg.validity} />
  <PackageDays days={pkg.availableDays} />
  {pkg.status !== 'active' || pkg.category?.active === false ? <Text style={s.caption}>{pkg.status === 'coming_soon' ? 'Coming soon' : 'Currently unavailable'}</Text> : null}
  <View style={s.storeBottom}><Text translate={false} style={s.price}>{money(pkg.price)}</Text><View style={s.detailPill}><Text style={s.detailText}>View details</Text><Text translate={false} style={s.detailText}>↗</Text></View></View>
 </SelectionPressable>;
}

export function PackageStats({ sessions, validity }: { sessions: number; validity: number }) {
 return <View style={s.stats}><View style={s.stat}><Text style={s.statNumber}>{sessions}</Text><Text style={s.caption}>sessions</Text></View><View style={s.divider} /><View style={s.stat}><Text style={s.statNumber}>{validity}</Text><Text style={s.caption}>days validity</Text></View></View>;
}

export function MembershipAction({ label, onPress, busy = false, disabled = false, secondary = false, testID }: { label: string; onPress: () => void; busy?: boolean; disabled?: boolean; secondary?: boolean; testID?: string }) {
 return <SelectionPressable testID={testID} disabled={busy || disabled} accessibilityRole="button" accessibilityState={{ disabled: busy || disabled, busy }} onPress={onPress} restColor={secondary ? '#EEEBE3' : brand.navy} style={[s.action, (busy || disabled) && { opacity: .5 }]}>{busy ? <ActivityIndicator color={secondary ? brand.navy : '#FFFFFF'} /> : null}<Text style={[s.actionLabel, secondary && { color: brand.navy }]}>{label}</Text></SelectionPressable>;
}

export function PackageDays({ days }: { days: JsonValue }) {
 const chosen = Array.isArray(days) ? days.filter((d): d is string => typeof d === 'string').map(d => d.toLowerCase().slice(0, 3)) : [];
 const allowed = chosen.length ? chosen : ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
 return <View style={{ gap: 10 }}><Text style={s.section}>Available days</Text><View style={s.days}>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => <View key={day} accessible accessibilityLabel={`${day}, ${allowed.includes(day.toLowerCase()) ? 'available' : 'unavailable'}`} style={[s.day, allowed.includes(day.toLowerCase()) && { backgroundColor: brand.goldSoft, borderColor: '#DEAF4660' }]}><Text style={{ fontSize: 11, color: allowed.includes(day.toLowerCase()) ? brand.accent : brand.muted }}>{day}</Text></View>)}</View></View>;
}

export const membershipStyles = StyleSheet.create({
 title: { fontSize: 24, lineHeight: 31, fontWeight: '700', color: brand.navy, letterSpacing: -.5 },
 caption: { fontSize: 13, lineHeight: 20, color: brand.muted },
 section: { fontSize: 14, lineHeight: 21, fontWeight: '600', color: brand.navy },
 panel: { padding: 18, gap: 14, backgroundColor: '#FFFFFF', borderRadius: 20, borderWidth: 1, borderColor: brand.border },
 price: { fontSize: 21, lineHeight: 28, fontWeight: '700', color: brand.navy, flexShrink: 1 },
});
const s = StyleSheet.create({
 ...membershipStyles,
 compactPass: { padding: 18, gap: 16, borderRadius: 20, borderWidth: 1, borderColor: brand.border },
 compactHeading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
 compactTitle: { flex: 1, fontSize: 16, lineHeight: 23, fontWeight: '600', color: brand.navy },
 compactArrow: { color: brand.muted, fontSize: 24, lineHeight: 28 },
 compactFacts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14 },
 compactBalance: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: 6 },
 compactNumber: { color: brand.accent, fontSize: 25, lineHeight: 31, fontWeight: '600' },
 compactExpiryLabel: { color: brand.muted, fontSize: 11, lineHeight: 17 },
 compactExpiry: { color: brand.navy, fontSize: 13, lineHeight: 19, fontWeight: '500' },
 pass: { backgroundColor: brand.navy, padding: 22, borderRadius: 24, gap: 20 },
 passTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, alignItems: 'center' },
 passBrand: { color: brand.gold, fontSize: 12, fontWeight: '700', letterSpacing: 2.5 },
 active: { color: '#F4DEA3', backgroundColor: '#DEAF4620', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6, fontSize: 11, overflow: 'hidden' },
 passBody: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'center' },
 passTitle: { color: '#FFFFFF', fontSize: 22, lineHeight: 29, letterSpacing: -.5, fontWeight: '600' },
 passMuted: { color: '#CBC8BF', fontSize: 12, lineHeight: 18 },
 passBottom: { borderTopWidth: 1, borderColor: '#FFFFFF22', paddingTop: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
 passDate: { color: '#FFFFFF', fontSize: 14, fontWeight: '500' },
 balance: { width: 102, height: 102, alignItems: 'center', justifyContent: 'center' },
 balanceNumber: { color: '#FFFFFF', fontSize: 32, lineHeight: 38, fontWeight: '600' },
 balanceLabel: { color: '#CBC8BF', fontSize: 10, lineHeight: 15 },
 store: { padding: 20, gap: 18, borderWidth: 1, borderColor: brand.border, borderRadius: 24 },
 storeImage: { width: '100%', height: 140, borderRadius: 16 },
 storeHeading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
 eyebrow: { color: brand.accent, fontSize: 11, fontWeight: '600' },
 art: { width: 64, height: 64, backgroundColor: brand.goldSoft, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
 stats: { flexDirection: 'row', alignItems: 'center', backgroundColor: brand.page, borderRadius: 16, paddingVertical: 14 },
 stat: { flex: 1, paddingHorizontal: 16, gap: 4 },
 statNumber: { color: brand.navy, fontSize: 23, fontWeight: '600' },
 divider: { width: 1, height: 35, backgroundColor: brand.border },
 storeBottom: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
 detailPill: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#F1EEE6', borderRadius: 22, paddingHorizontal: 14, paddingVertical: 12 },
 detailText: { color: brand.navy, fontSize: 12, fontWeight: '600' },
 action: { minHeight: 52, paddingHorizontal: 18, paddingVertical: 15, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, borderRadius: 18 },
 actionLabel: { color: '#FFFFFF', textAlign: 'center', fontSize: 14, lineHeight: 21, fontWeight: '600', flexShrink: 1 },
 days: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
 day: { minWidth: 34, minHeight: 36, paddingHorizontal: 7, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: brand.border },
});
