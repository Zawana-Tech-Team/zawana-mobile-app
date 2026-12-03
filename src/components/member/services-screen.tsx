import { LocalizedText as Text, useLanguage } from '@/localization/provider';
import { router, type Href } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { brand } from '@/design/tokens';
import { AuthIcon } from '../auth/ui/auth-icon';
import { SelectionPressable } from '../booking/selection-pressable';
import { MemberPage } from './ui';

const decorative = Platform.OS === 'web'
  ? { 'aria-hidden': true as const }
  : { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const };

function BookingArtwork({ coaching }: { coaching: boolean }) {
  return <View style={[styles.artwork, coaching ? styles.trainingArt : styles.courtArt]} pointerEvents="none">
    <Svg width="100%" height="100%" viewBox="0 0 320 102" fill="none" {...decorative}>
      {coaching ? <>
        <Circle cx="170" cy="50" r="53" fill="#F1E5C5" />
        <Path d="M37 77c40-41 76 24 131-13s79-41 118-24" stroke="#C5AA6D" strokeWidth="1" strokeDasharray="3 6" />
        <G transform="rotate(-28 144 45)" stroke={brand.navy} strokeWidth="2">
          <Ellipse cx="144" cy="34" rx="17" ry="23" fill="#FFFBF0" />
          <Path d="M132 18v32M140 12v44M148 12v44M156 18v32M128 25h32M127 34h34M129 43h30M141 57l-2 10v22h10V67l-2-10" strokeWidth="1" />
          <Path d="M139 74h10M139 79h10M139 84h10" strokeWidth="1.5" />
        </G>
        <G transform="translate(38 0) rotate(25 148 44)" stroke={brand.accent} strokeWidth="2">
          <Ellipse cx="148" cy="30" rx="14" ry="19" fill="#FFFBF0" />
          <Path d="M140 14v32M148 11v38M156 14v32M135 23h26M134 31h28M136 39h24M145 49v10h6V49M145 59v22h6V59" strokeWidth="1" />
        </G>
        <Circle cx="233" cy="32" r="4" fill={brand.gold} />
        <Circle cx="78" cy="28" r="2" fill="#C5AA6D" />
      </> : <>
        <Circle cx="160" cy="51" r="65" fill="#DCE7DA" />
        <Ellipse cx="160" cy="88" rx="91" ry="6" fill="#CCD8CA" />
        <Path d="m100 14 135 14-15 61L85 75Z" fill="#49634D" />
        <G stroke="#F6F3DE" strokeWidth="0.9" strokeLinejoin="round">
          <Path d="m108 21 119 12-14 49L94 69Z" />
          <Path d="m117 22-14 48M217 32l-14 49M103 40l119 12M98 55l119 13M167 27l-5 19M152 61l-5 14" />
        </G>
        <Path d="m93 46 133 14" stroke="#F4E4B7" strokeWidth="2" />
        <Path d="M93 40v13M226 54v13" stroke={brand.gold} strokeWidth="2" />
        <Circle cx="61" cy="36" r="3" fill={brand.gold} />
        <Path d="M256 65h18M265 56v18" stroke="#9BAB92" strokeWidth="1" />
      </>}
    </Svg>
  </View>;
}

function BookingChoice({ title, description, href, testID, coaching = false }: {
  title: string; description: string; href: Href; testID: string; coaching?: boolean;
}) {
  const { t } = useLanguage();
  return <SelectionPressable testID={testID} accessibilityRole="button" accessibilityLabel={`${t(title)}. ${t(description)}`} onPress={() => router.push(href)} restColor={brand.surface} style={styles.card}>
    <BookingArtwork coaching={coaching} />
    <View style={styles.details}>
      <View style={styles.copy}><Text style={styles.title}>{title}</Text><Text style={styles.description}>{description}</Text></View>
      <View style={styles.arrow} accessible={false}><AuthIcon name="arrow" size={18} color={brand.navy} /></View>
    </View>
  </SelectionPressable>;
}

export function ServicesScreen() {
  return <MemberPage title="Book." sectionLabel="" tab="Book">
    <BookingChoice title="Court Rental" description="Choose a court and time to play." href="/(member)/book" testID="book-court-rental" />
    <BookingChoice title="Private Course" description="Choose a course and train with a coach." href="/(member)/private-course" testID="book-private-course" coaching />
  </MemberPage>;
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, borderWidth: 1, borderColor: brand.border, overflow: 'hidden' },
  artwork: { height: 104, width: '100%' },
  courtArt: { backgroundColor: '#EDF1E9' },
  trainingArt: { backgroundColor: '#F7F0DE' },
  details: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 },
  copy: { flex: 1, gap: 6 },
  title: { color: brand.navy, fontSize: 20, lineHeight: 26, fontWeight: '600', letterSpacing: -0.4 },
  description: { color: brand.muted, fontSize: 13, lineHeight: 20 },
  arrow: { width: 40, height: 40, borderRadius: 20, backgroundColor: brand.goldSoft, alignItems: 'center', justifyContent: 'center' },
});
