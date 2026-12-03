import { LocalizedText as Text } from "@/localization/provider";
import { Image } from 'expo-image';
import { StyleSheet,  View} from 'react-native';
import type { DashboardCoach } from '@/auth/types';
import type { PrivateCourse } from '@/booking/private-course';
import { brand } from '@/design/tokens';
import { BookingGlyph } from '../booking/rental-presentation';
import { AuthIcon } from '../auth/ui/auth-icon';
import { SelectionPressable } from '../booking/selection-pressable';
import { money } from './ui';

export function eligibleCoaches(coaches: DashboardCoach[]) {
  return coaches.filter(coach => coach.status === 'active' && coach.department === 'Badminton');
}

function SelectionMark({ selected }: { selected: boolean }) {
  return <View style={[s.mark, selected && s.markSelected]}>{selected ? <AuthIcon name="check" size={14} color={brand.navy} /> : null}</View>;
}

export function PackageChoice({ course, selected, imageUrl, onSelect }: { course: PrivateCourse; selected: boolean; imageUrl?: string; onSelect: () => void }) {
  const count = eligibleCoaches(course.coaches).length;
  return <SelectionPressable testID={`private-package-${course.id}`} selected={selected} selectedColor={brand.surface} restColor={brand.surface}
    accessibilityRole="button" accessibilityState={{ selected, disabled: !count }} aria-selected={selected} disabled={!count} onPress={onSelect}
    style={[s.package, selected && s.selected, !count && { opacity: .5 }]}>
    <View style={s.row}>
      {imageUrl ? <Image source={{ uri: imageUrl }} contentFit="cover" style={s.thumbnail} /> : <View style={s.packageIcon}><AuthIcon name="badminton" color={brand.accent} size={29} /></View>}
      <View style={s.copy}><Text style={s.category}>{course.category}</Text><Text style={s.title}>{course.title}</Text></View>
      <SelectionMark selected={selected} />
    </View>
    <Text style={s.body} numberOfLines={selected ? undefined : 2}>{course.description}</Text>
    <View style={s.facts}><Text style={s.price}>{money(course.price)}</Text><View style={s.duration}><BookingGlyph step={1} size={15} /><Text style={s.body}>{course.duration} min</Text></View></View>
    {!count ? <Text style={s.body}>No coaches available</Text> : null}
  </SelectionPressable>;
}

export function CoachChoice({ coach, selected, imageUrl, onSelect, onProfile }: { coach: DashboardCoach; selected: boolean; imageUrl?: string; onSelect: () => void; onProfile: () => void }) {
  return <View style={[s.coach, selected && s.selected]}>
    <SelectionPressable testID={`private-coach-${coach.id}`} selected={selected} selectedColor={brand.surface} restColor={brand.surface}
      accessibilityRole="button" accessibilityState={{ selected }} aria-selected={selected} onPress={onSelect} style={[s.row, s.coachBody]}>
      {imageUrl ? <Image source={{ uri: imageUrl }} contentFit="cover" style={s.avatar} /> : <View style={s.initials}><Text style={s.initialsText}>{coach.name.split(' ').map(name => name[0]).slice(0, 2).join('')}</Text></View>}
      <View style={s.copy}><Text style={s.title}>{coach.name}</Text><Text style={s.body} numberOfLines={selected ? undefined : 2}>{coach.specialty}</Text></View>
      <SelectionMark selected={selected} />
    </SelectionPressable>
    <SelectionPressable style={s.profile} restColor={brand.page} accessibilityRole="button" accessibilityLabel={`View ${coach.name}’s profile`} testID={`coach-profile-${coach.id}`} onPress={onProfile}><AuthIcon name="person" size={15} color={brand.accent} /><Text style={[s.body, { flex: 1, color: brand.accent, fontWeight: '600' }]}>View profile</Text><AuthIcon name="arrow" size={15} color={brand.accent} /></SelectionPressable>
  </View>;
}

const s = StyleSheet.create({
  package: { padding: 18, borderRadius: 22, borderWidth: 1, borderColor: brand.border, gap: 12 },
  selected: { borderColor: brand.gold },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  copy: { flex: 1, gap: 4 },
  category: { fontSize: 9, letterSpacing: 1, fontWeight: '700', color: brand.accent },
  title: { fontSize: 17, lineHeight: 24, fontWeight: '600', color: brand.navy },
  body: { fontSize: 12, lineHeight: 19, color: brand.muted },
  facts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderTopWidth: 1, borderColor: brand.border, paddingTop: 14 },
  price: { fontSize: 18, lineHeight: 25, fontWeight: '600', color: brand.navy },
  mark: { width: 22, height: 22, borderRadius: 11, borderWidth: 1, borderColor: brand.border, alignItems: 'center', justifyContent: 'center' },
  markSelected: { backgroundColor: brand.gold, borderColor: brand.gold },
  thumbnail: { width: 54, height: 54, borderRadius: 16 },
  packageIcon: { width: 54, height: 54, borderRadius: 16, backgroundColor: brand.goldSoft, alignItems: 'center', justifyContent: 'center' },
  duration: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: brand.page, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 10 },
  coach: { borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: brand.border },
  coachBody: { padding: 18 },
  avatar: { width: 54, height: 54, borderRadius: 18 },
  initials: { width: 54, height: 54, borderRadius: 18, backgroundColor: brand.goldSoft, alignItems: 'center', justifyContent: 'center' },
  initialsText: { color: brand.navy, fontWeight: '700', fontSize: 16 },
  profile: { minHeight: 48, paddingVertical: 12, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderColor: brand.border, backgroundColor: brand.page },
});
