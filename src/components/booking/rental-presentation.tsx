import { LocalizedText as Text, useLanguage } from '@/localization/provider';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { brand } from '@/design/tokens';
import { SelectionPressable } from './selection-pressable';
import { money, total } from '@/booking/domain';
import type { Slot } from '@/booking/types';
import { StepProgress } from './booking-progress';

export function BookingGlyph({ step, size = 24, color = brand.accent }: { step: number; size?: number; color?: string }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...(Platform.OS === 'web' ? { 'aria-hidden': true as const } : { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const })}>
    {step === 4 ? <Path d="m6 12 4 4 8-9" /> : step === 0 ? <><Rect x="3" y="5" width="18" height="16" rx="3" /><Path d="M7 3v4M17 3v4M3 10h18M8 15h2M14 15h2" /></> : step === 2 ? <Path d="m3 7 9-4 9 4-9 4-9-4Zm0 5 9 4 9-4M3 17l9 4 9-4" /> : step === 3 ? <><Rect x="5" y="2" width="14" height="20" rx="1" /><Path d="M7 2v20M17 2v20M5 12h14M5 7h14M5 17h14M12 2v5M12 17v5" /></> : <><Circle cx="12" cy="12" r="9" /><Path d="M12 6v6l4 2" /></>}
  </Svg>;
}

export function RentalHeader({ steps, current }: { steps: readonly string[]; current: number }) {
  return <View style={p.header}><View style={p.emblem}><BookingGlyph step={current} /></View><View style={p.headerProgress}><StepProgress compact steps={steps} current={current} /></View></View>;
}

export function RentalSummary({ text, step }: { text: string; step: number }) {
  return <View style={p.summary} accessibilityLiveRegion="polite"><View style={p.summaryIcon}><BookingGlyph step={step} size={21} color={brand.navy} /></View><Text style={p.summaryText}>{text}</Text></View>;
}

export function RentalAction({ label, step, onPress, disabled = false, busy = false, secondary = false, testID }: { label: string; step: number; onPress: () => void; disabled?: boolean; busy?: boolean; secondary?: boolean; testID?: string }) {
 const { t } = useLanguage();
 return <SelectionPressable testID={testID} accessibilityRole="button" accessibilityLabel={t(label)} accessibilityState={{ disabled: disabled || busy, busy }} disabled={disabled || busy} onPress={onPress} restColor={secondary ? '#EEEBE3' : brand.navy} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, minHeight: secondary ? 48 : 56, paddingVertical: 10, paddingHorizontal: 16, opacity: disabled || busy ? .5 : 1 }}>
  <View style={{ width: 32, height: 32, borderRadius: 11, backgroundColor: secondary ? '#DEAF4620' : '#FFFFFF18', alignItems: 'center', justifyContent: 'center' }}>{busy ? <ActivityIndicator color={brand.gold} /> : <BookingGlyph step={step} size={20} color={secondary ? brand.accent : brand.gold} />}</View>
  <Text style={{ flex: 1, fontSize: 14, lineHeight: 21, fontWeight: '600', color: secondary ? brand.navy : '#FFFFFF' }}>{label}</Text><Text translate={false} style={{ fontSize: 19, color: secondary ? brand.accent : brand.gold }}>{secondary ? '+' : '→'}</Text>
 </SelectionPressable>;
}

export function RentalCartLink({ slots, onPress }: { slots: Slot[]; onPress: () => void }) {
 const { t } = useLanguage();
 return <SelectionPressable testID="rental-saved-booking" accessibilityRole="button" accessibilityLabel={`${t('Review saved booking')}, ${slots.length}`} onPress={onPress} restColor={brand.goldSoft} style={{ borderRadius: 18, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}><BookingGlyph step={4} size={24} /><View style={{ flex: 1, gap: 4 }}><Text style={{ fontSize: 13, fontWeight: '600', color: brand.navy }}>Your booking</Text><Text style={{ fontSize: 12, color: brand.muted }}>{slots.length} <Text>court-hours</Text> · {money(total(slots))}</Text></View><Text translate={false} style={{ fontSize: 23, color: brand.accent }}>›</Text></SelectionPressable>;
}

export const rentalStyles = StyleSheet.create({
  footer: { gap: 12 },
});

const p = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 6, paddingBottom: 2 },
  emblem: { width: 42, height: 42, borderRadius: 14, backgroundColor: brand.goldSoft, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#EADCB6' },
  headerProgress: { flex: 1, minWidth: 0 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  summaryIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: '#EEEBE3', alignItems: 'center', justifyContent: 'center' },
  summaryText: { flex: 1, color: brand.navy, fontSize: 14, fontWeight: '600', lineHeight: 21 },

});
