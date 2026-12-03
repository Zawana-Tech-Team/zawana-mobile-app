import { LocalizedText as Text } from '@/localization/provider';
import { useCallback } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { useAuth } from '@/auth/auth-provider';
import { useResource } from '@/booking/use-resource';
import { mediaUrl } from '@/booking/media';
import { brand } from '@/design/tokens';
import { f } from '../booking/flow-ui';
import { PrivateCourseAction, PrivateCourseGlyph } from './private-course-presentation';
import { MemberPage, Notice, money } from './ui';

export function CoachDetailScreen() {
 const { id, courseId } = useLocalSearchParams<{ id: string; courseId?: string }>();
 const { api, user } = useAuth();
 const catalog = useResource(useCallback((signal: AbortSignal) => api.getPrivateCourses({ signal }), [api]), user?.id ?? '', !!user);
 const courses = catalog.data?.filter(c => c.status === 'active' && c.coaches.some(coach => coach.id === id && coach.status === 'active' && coach.department === 'Badminton')) ?? [];
 const coach = courses.flatMap(c => c.coaches).find(c => c.id === id);
 const course = courses.find(c => c.id === courseId) ?? courses[0];
 return <MemberPage title="Meet your coach." sectionLabel="" tab="Book" back footer={coach && course ? <PrivateCourseAction step={1} label="Choose this coach" testID="choose-profile-coach" onPress={() => router.dismissTo({ pathname: '/(member)/private-course', params: { profileCoachId: coach.id, profileCourseId: course.id } })} /> : undefined}>
  <Notice loading={catalog.loading} error={catalog.error} onRetry={catalog.retry} />
  {coach ? <>
   <View style={s.profile}>
    <View style={s.heading}>{coach.imageUrl ? <Image source={{ uri: mediaUrl(coach.imageUrl) }} contentFit="cover" style={s.avatar} /> : <View style={[s.avatar, s.initials]}><Text translate={false} style={s.initialsText}>{coach.name.split(' ').map(n => n[0]).slice(0, 2).join('')}</Text></View>}<View style={{ flex: 1, gap: 8 }}><Text style={s.department}>{coach.department} <Text style={s.department}>coach</Text></Text><Text style={s.name}>{coach.name}</Text></View></View>
    <Text style={f.caption}>{coach.specialty}</Text>
   </View>
   <Text style={s.section}>Private courses</Text>
   {courses.map(c => <View key={c.id} style={[s.course, c.id === course?.id && { borderColor: brand.gold }]}>
    <Text style={s.department}>{c.category}</Text><Text style={s.title}>{c.title}</Text><Text style={f.caption}>{c.description}</Text>
    <View style={s.facts}><Text style={s.price}>{money(c.price)}</Text><View style={s.duration}><PrivateCourseGlyph step={3} size={16} /><Text style={f.caption}>{c.duration} <Text style={f.caption}>minutes</Text></Text></View></View>
    <PrivateCourseAction secondary step={0} label={c.id === courseId ? 'Continue with this course' : 'Choose this course'} onPress={() => router.dismissTo({ pathname: '/(member)/private-course', params: { profileCoachId: coach.id, profileCourseId: c.id } })} />
   </View>)}
  </> : catalog.data ? <View style={s.course}><Text style={s.title}>Coach unavailable.</Text><Text style={f.caption}>Choose another coach from the current course catalog.</Text><PrivateCourseAction label="Choose another coach" step={1} onPress={() => router.dismissTo('/(member)/private-course')} /></View> : null}
 </MemberPage>;
}
const s = StyleSheet.create({
 profile: { padding: 20, gap: 18, borderRadius: 24, borderWidth: 1, borderColor: brand.border, backgroundColor: brand.surface },
 heading: { flexDirection: 'row', alignItems: 'center', gap: 16 },
 avatar: { width: 82, height: 82, borderRadius: 24 },
 initials: { backgroundColor: brand.goldSoft, alignItems: 'center', justifyContent: 'center' },
 initialsText: { color: brand.accent, fontSize: 28, fontWeight: '600' },
 name: { fontSize: 23, lineHeight: 30, fontWeight: '600', color: brand.navy, letterSpacing: -.4 },
 department: { fontSize: 11, lineHeight: 18, color: brand.accent, fontWeight: '600' },
 section: { fontSize: 15, lineHeight: 23, color: brand.navy, fontWeight: '600' },
 course: { padding: 18, borderRadius: 22, borderWidth: 1, borderColor: brand.border, backgroundColor: brand.surface, gap: 12 },
 title: { color: brand.navy, fontSize: 17, lineHeight: 24, fontWeight: '600' },
 facts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 6 },
 price: { fontSize: 18, lineHeight: 25, color: brand.navy, fontWeight: '600' },
 duration: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8, borderRadius: 12, backgroundColor: brand.page },
});
