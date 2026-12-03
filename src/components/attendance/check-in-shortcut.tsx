import { Platform, StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { brand } from '@/design/tokens';
import { LocalizedText as Text, useLanguage } from '@/localization/provider';
import { AuthIcon } from '../auth/ui/auth-icon';
import { SelectionPressable } from '../booking/selection-pressable';

/** A single generous tap target; the illustration and arrow are decorative. */
export function CheckInShortcut({ kind, onPress }: { kind: 'scan' | 'history'; onPress: () => void }) {
 const { t } = useLanguage(), scan = kind === 'scan';
 const label = scan ? 'Scan Check-in' : 'Check-in history';
 return <SelectionPressable testID={scan ? 'member-scan-check-in' : 'member-check-in-history'} accessibilityRole="button" accessibilityLabel={t(label)} onPress={onPress} restColor={scan ? brand.navy : brand.surface} style={s.card}>
  <View style={[s.art, scan && { backgroundColor: brand.gold }]}>
   {scan ? <Svg {...(Platform.OS === 'web' ? { 'aria-hidden': true as const } : { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const })} width={42} height={42} viewBox="0 0 42 42"><Path d="M3 12V6a3 3 0 0 1 3-3h6M30 3h6a3 3 0 0 1 3 3v6M39 30v6a3 3 0 0 1-3 3h-6M12 39H6a3 3 0 0 1-3-3v-6" fill="none" stroke={brand.navy} strokeWidth={1.6} strokeLinecap="round" /><Rect x={10} y={10} width={8} height={8} rx={1.5} fill={brand.navy} /><Rect x={24} y={10} width={8} height={8} rx={1.5} fill={brand.navy} /><Rect x={10} y={24} width={8} height={8} rx={1.5} fill={brand.navy} /><Path d="M24 24h4v4h-4zM28 28h4v4h-4zM24 30h2v2h-2zM30 24h2v2h-2z" fill={brand.navy} /></Svg> : <AuthIcon name="calendar" size={32} color={brand.accent} />}
  </View>
  <View style={{ flex: 1, gap: 5 }}><Text style={[s.title, scan && { color: '#FFFFFF' }]}>{label}</Text><Text style={[s.caption, scan && { color: '#D2CFC5' }]}>{scan ? 'Scan. Confirm. Play.' : 'Your visits, on the calendar.'}</Text></View>
  <View style={[s.arrow, scan && { backgroundColor: '#FFFFFF15' }]}><AuthIcon name="arrow" size={17} color={scan ? brand.gold : brand.accent} /></View>
 </SelectionPressable>;
}
const s = StyleSheet.create({
 card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 22, borderWidth: 1, borderColor: brand.border, minHeight: 96 },
 art: { width: 58, height: 58, borderRadius: 18, backgroundColor: brand.goldSoft, alignItems: 'center', justifyContent: 'center' },
 title: { color: brand.navy, fontSize: 16, lineHeight: 23, fontWeight: '600' },
 caption: { color: brand.muted, fontSize: 11, lineHeight: 17 },
 arrow: { width: 30, height: 30, borderRadius: 15, backgroundColor: brand.page, justifyContent: 'center', alignItems: 'center' },
});
