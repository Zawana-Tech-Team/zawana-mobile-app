import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { LocalizedText as Text, useLanguage } from '@/localization/provider';
import { brand } from '@/design/tokens';
import { AuthIcon, type AuthIconName } from '../auth/ui/auth-icon';
import { Button } from '../member/ui';
import { ContextSurface } from '../shared/context-surface';
import { SelectionPressable } from './selection-pressable';

export type ActivityOption = { value: string; label: string; icon?: AuthIconName };

export function ActivitySections({ value, options, onChange }: {
  value: string; options: readonly ActivityOption[]; onChange: (value: string) => void;
}) {
  const { t } = useLanguage();
  return <View style={styles.navigation} accessibilityRole="tablist" accessibilityLabel={t('Activity sections')}>
    {options.map(option => <SelectionPressable key={option.value} testID={`activity-section-${option.value}`} accessibilityRole="tab" accessibilityLabel={t(option.label)} accessibilityState={{ selected: option.value === value }} aria-selected={option.value === value} selected={option.value === value} selectedColor={brand.navy} restColor="transparent" onPress={() => onChange(option.value)} style={styles.section}>
      {option.icon ? <AuthIcon name={option.icon} size={19} color={option.value === value ? brand.gold : brand.muted} /> : null}
      <Text style={[styles.sectionLabel, option.value === value && styles.activeText]}>{option.label}</Text>
    </SelectionPressable>)}
  </View>;
}

export function FilterIcon() {
  return <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={brand.navy} strokeWidth={1.6} strokeLinecap="round" {...(Platform.OS === 'web' ? { 'aria-hidden': true as const } : { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const })}>
    <Path d="M3 7h8M17 7h4M3 17h4M13 17h8" /><Circle cx="14" cy="7" r="3" /><Circle cx="10" cy="17" r="3" />
  </Svg>;
}

function FilterChoices({ label, value, options, onChange, testID, columns }: {
  label: string; value: string; options: readonly ActivityOption[]; onChange: (value: string) => void; testID: string; columns: 2 | 3;
}) {
  const { t } = useLanguage();
  return <View style={styles.group}>
    <Text accessibilityRole="header" style={styles.groupLabel}>{label}</Text>
    <View style={styles.choices} accessibilityRole="radiogroup" accessibilityLabel={t(label)}>
      {options.map(option => <SelectionPressable key={option.value} testID={`${testID}-${option.value}`} accessibilityRole="radio" accessibilityLabel={t(option.label)} accessibilityState={{ checked: option.value === value }} aria-checked={option.value === value} selected={option.value === value} selectedColor={brand.navy} restColor={brand.surface} style={[styles.choice, { flexBasis: columns === 3 ? '28%' : '44%' }, option.value === value && styles.selected]} onPress={() => onChange(option.value)}>
        <Text style={[styles.choiceLabel, option.value === value && styles.activeText]}>{option.label}</Text>
      </SelectionPressable>)}
    </View>
  </View>;
}

/** Draft choices are applied together; closing the panel leaves the current results unchanged. */
export function BookingFilters({ period, kind, periods, kinds, onApply, onClose }: {
  period: string; kind: string; periods: readonly ActivityOption[]; kinds: readonly ActivityOption[];
  onApply: (period: string, kind: string) => void; onClose: () => void;
}) {
  const [draftPeriod, setDraftPeriod] = useState(period), [draftKind, setDraftKind] = useState(kind);
  const { t } = useLanguage();
  return <ContextSurface title="Filter bookings" variant="profile" icon="calendar" visible onClose={onClose} footer={<>
    <Button label="Show bookings" testID="activity-apply-filters" onPress={() => onApply(draftPeriod, draftKind)} />
    <SelectionPressable accessibilityRole="button" accessibilityLabel={t('Reset filters')} testID="activity-reset-filters" onPress={() => { setDraftPeriod('upcoming'); setDraftKind('all'); }} restColor="transparent" style={styles.reset}><Text style={styles.resetLabel}>Reset filters</Text></SelectionPressable>
  </>}>
    <FilterChoices label="Booking status" value={draftPeriod} options={periods} onChange={setDraftPeriod} testID="activity-period" columns={3} />
    <FilterChoices label="Booking type" value={draftKind} options={kinds} onChange={setDraftKind} testID="activity-kind" columns={2} />
  </ContextSurface>;
}

const styles = StyleSheet.create({
  navigation: { flexDirection: 'row', gap: 3, padding: 4, borderRadius: 18, borderWidth: 1, borderColor: brand.border, backgroundColor: brand.surface },
  section: { flex: 1, minWidth: 0, minHeight: 68, borderRadius: 13, paddingHorizontal: 2, paddingVertical: 10, gap: 7, alignItems: 'center', justifyContent: 'center' },
  sectionLabel: { color: brand.muted, fontSize: 11, lineHeight: 16, fontWeight: '600', textAlign: 'center' },
  activeText: { color: '#FFFDF7' },
  group: { gap: 12, paddingBottom: 6 }, groupLabel: { color: brand.navy, fontSize: 14, lineHeight: 21, fontWeight: '600' },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { flexGrow: 1, minWidth: 0, minHeight: 52, justifyContent: 'center', paddingHorizontal: 10, paddingVertical: 12, borderRadius: 13, borderWidth: 1, borderColor: brand.border },
  selected: { borderColor: brand.gold }, choiceLabel: { color: brand.navy, fontSize: 12, lineHeight: 18, fontWeight: '600', textAlign: 'center' },
  reset: { minHeight: 44, alignItems: 'center', justifyContent: 'center' }, resetLabel: { color: brand.muted, fontSize: 13, lineHeight: 20, fontWeight: '600' },
});
