import { LocalizedText as Text, useLanguage } from '@/localization/provider';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { brand } from '@/design/tokens';
import { AuthIcon } from '../auth/ui/auth-icon';
import { StepProgress } from '../booking/booking-progress';
import { BookingGlyph } from '../booking/rental-presentation';
import { SelectionPressable } from '../booking/selection-pressable';

export function PrivateCourseGlyph({ step, color = brand.accent, size = 22 }: { step: number; color?: string; size?: number }) {
 return step === 0 || step === 1 || step === 2 ? <AuthIcon name={step === 0 ? 'badminton' : step === 1 ? 'person' : 'calendar'} color={color} size={size} /> : <BookingGlyph step={step === 3 ? 1 : step === 4 ? 2 : step === 5 ? 3 : 4} color={color} size={size} />;
}

export function PrivateCourseHeader({ steps, current }: { steps: readonly string[]; current: number }) {
 return <View style={s.header}><View style={s.emblem}><PrivateCourseGlyph step={current} /></View><View style={{ flex: 1, minWidth: 0 }}><StepProgress compact label="PRIVATE COACHING" steps={steps} current={current} /></View></View>;
}

export function PrivateCourseAction({ label, onPress, step = 6, busy = false, disabled = false, secondary = false, testID }: { label: string; onPress: () => void; step?: number; busy?: boolean; disabled?: boolean; secondary?: boolean; testID?: string }) {
 const { t } = useLanguage();
 return <SelectionPressable testID={testID} accessibilityRole="button" accessibilityLabel={t(label)} accessibilityState={{ busy, disabled: disabled || busy }} disabled={disabled || busy} onPress={onPress} restColor={secondary ? '#EEEBE3' : brand.navy} style={[s.action, (disabled || busy) && { opacity: .5 }]}>
  <View style={[s.actionIcon, secondary && { backgroundColor: '#DEAF4620' }]}>{busy ? <ActivityIndicator color={secondary ? brand.accent : brand.gold} /> : <PrivateCourseGlyph step={step} color={secondary ? brand.accent : brand.gold} size={20} />}</View>
  <Text style={[s.actionLabel, secondary && { color: brand.navy }]}>{label}</Text><AuthIcon name="arrow" size={17} color={secondary ? brand.accent : brand.gold} />
 </SelectionPressable>;
}

export function PrivateCourseSummary({ step, text }: { step: number; text: string | undefined }) {
 return <View style={s.summary} accessibilityLiveRegion="polite"><View style={s.summaryIcon}><PrivateCourseGlyph step={step} size={18} color={brand.navy} /></View><Text numberOfLines={2} style={s.summaryText}>{text}</Text></View>;
}

const s = StyleSheet.create({
 header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 6, paddingBottom: 2 },
 emblem: { width: 42, height: 42, borderRadius: 14, backgroundColor: brand.goldSoft, borderWidth: 1, borderColor: '#EADCB6', justifyContent: 'center', alignItems: 'center' },
 action: { minHeight: 56, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 18, flexDirection: 'row', alignItems: 'center', gap: 12 },
 actionIcon: { width: 32, height: 32, borderRadius: 11, backgroundColor: '#FFFFFF18', alignItems: 'center', justifyContent: 'center' },
 actionLabel: { flex: 1, fontSize: 14, lineHeight: 21, fontWeight: '600', color: '#FFFFFF' },
 summary: { flexDirection: 'row', alignItems: 'center', gap: 10 },
 summaryIcon: { width: 32, height: 32, borderRadius: 11, backgroundColor: '#EEEBE3', justifyContent: 'center', alignItems: 'center' },
 summaryText: { flex: 1, fontSize: 12, lineHeight: 19, color: brand.muted },
});
