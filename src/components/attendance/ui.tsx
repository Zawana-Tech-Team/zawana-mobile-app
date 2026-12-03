import { LocalizedText as Text, useLanguage } from "@/localization/provider";
import { SelectionPressable } from "../booking/selection-pressable";
import { ActivityIndicator, StyleSheet,  View} from "react-native";
import { AuthIcon, type AuthIconName } from "../auth/ui/auth-icon";
import { ContextSurface } from "../shared/context-surface";

import { useCallback, useState } from "react";
import { useAuth } from "@/auth/auth-provider";
import { useResource } from "@/booking/use-resource";
import type { AttendanceDetail, AttendanceRecord, AttendanceStatus } from "@/attendance/domain";
import { categoryLabel } from "@/attendance/domain";
import { brand } from "@/design/tokens";
import { Notice, shortDate } from "../member/ui";

const statuses: Record<AttendanceStatus, { label: string; color: string; background: string }> = {
  pending: { label: "Not recorded", color: brand.info, background: "#EFF6FF" },
  present: { label: "Present", color: "#166534", background: "#F0FDF4" },
  late: { label: "Late", color: "#92400E", background: "#FFFBEB" },
  absent: { label: "Absent", color: "#991B1B", background: "#FEF2F2" },
  excused: { label: "Excused", color: brand.muted, background: "#F3F4F6" },
};
export function AttendanceAction({ label, onPress, disabled = false, busy = false, secondary = false, testID, icon }: { label: string; onPress: () => void; disabled?: boolean; busy?: boolean; secondary?: boolean; testID?: string; icon?: AuthIconName }) {
 const { t } = useLanguage(), glyph = icon ?? (secondary ? undefined : 'arrow');
 return <SelectionPressable testID={testID} accessibilityRole="button" accessibilityLabel={t(label)} accessibilityState={{ disabled: disabled || busy, busy }} disabled={disabled || busy} onPress={onPress} restColor={secondary ? '#EEEBE3' : brand.navy} style={{ minHeight: 56, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, opacity: disabled || busy ? .5 : 1 }}>
  {busy ? <ActivityIndicator color={secondary ? brand.navy : '#FFFFFF'} /> : glyph ? <View style={{ width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: secondary ? '#DEAF4620' : '#FFFFFF18' }}><AuthIcon name={glyph} color={secondary ? brand.accent : brand.gold} size={19} /></View> : null}
  <Text style={{ color: secondary ? brand.navy : '#FFFFFF', fontSize: 14, lineHeight: 21, fontWeight: '600', textAlign: glyph ? 'left' : 'center', flexGrow: glyph ? 1 : 0, flexBasis: glyph ? 0 : 'auto', flexShrink: 1 }}>{label}</Text>
 </SelectionPressable>;
}
export function AttendanceStatusBadge({ status }: { status: AttendanceStatus }) {
  const token = statuses[status];
  return <View style={[a.badge, { backgroundColor: token.background }]}><Text style={{ color: token.color, fontWeight: "600", fontSize: 12 }}>{token.label}</Text></View>;
}
export function Fact({ label, value }: { label: string; value: string }) {
  return <View style={a.fact}><Text style={a.muted}>{label}</Text><Text style={a.factValue}>{value}</Text></View>;
}
export function PackageUsageCard({ item }: { item: NonNullable<AttendanceRecord["package"]> }) {
  const progress = item.total > 0 ? Math.min(1, Math.max(0, item.used / item.total)) : 0;
  return <View style={a.card}>
    <Text style={a.kicker}>{categoryLabel(item.categoryCode).toUpperCase()} PACKAGE</Text>
    <Text style={a.title}>{item.name}</Text>
    <Fact label="Sessions remaining" value={`${item.remaining} of ${item.total}`} />
    <View style={a.track} accessibilityRole="progressbar" accessibilityLabel="Package sessions used" accessibilityValue={{ min: 0, max: item.total, now: item.used }}><View style={[a.fill, { width: `${progress * 100}%` }]} /></View>
    <Fact label="Valid until" value={shortDate(item.expiryDate)} />
    <Text style={a.muted}>Balance reported by ZAWANA · {item.status}</Text>
  </View>;
}
export function AttendanceCard({ item, onPress, showMember = false }: { item: AttendanceRecord; onPress: () => void; showMember?: boolean }) {
  return <SelectionPressable testID={`attendance-row-${item.kind}-${item.id}`} onPress={onPress} accessibilityRole="button" accessibilityLabel={`${showMember ? item.name + ', ' : ''}${item.title}, ${shortDate(item.date)}, ${statuses[item.status].label}. View attendance details.`} style={[a.card, { flexDirection: 'row', alignItems: 'center', gap: 14 }]}>
    <View style={{ width: 3, alignSelf: 'stretch', borderRadius: 2, backgroundColor: statuses[item.status].color }} />
    <View style={{ flex: 1, gap: 5 }}><Text style={a.title}>{showMember ? item.name : item.title}</Text><Text style={a.muted}>{showMember ? item.title + ' · ' : ''}{item.time}</Text><View style={a.row}><Text style={[a.muted, { fontSize: 11 }]}>{shortDate(item.date)}</Text><Text style={{ color: statuses[item.status].color, fontSize: 11, fontWeight: '600' }}>{statuses[item.status].label}</Text></View></View><Text style={a.link}>›</Text>
  </SelectionPressable>;
}
export function AttendanceDetailSheet({ item, onClose, premium = false }: { item: AttendanceRecord | null; onClose: () => void; premium?: boolean }) {
  const { api, user } = useAuth();
  const id = item?.id ?? "", kind = item?.kind ?? "course";
  const detail = useResource(useCallback((signal: AbortSignal) => api.getAttendanceDetail(kind, id, { signal }), [api, kind, id]), `${user?.id}:${kind}:${id}`, !!item);
  return <ContextSurface title="Session details" icon="calendar" variant={premium ? "profile" : "default"} visible={!!item} onClose={onClose}>
          {item ? premium ? <MemberAttendanceDetailBody key={`${item.kind}:${item.id}`} item={item} detail={detail} /> : <>
            <Text style={a.title}>{item.title}</Text><AttendanceStatusBadge status={item.status} />
            {!premium ? <Fact label="Member" value={item.name} /> : null}<Fact label="Date" value={shortDate(item.date)} /><Fact label="Time" value={item.time} />
            <Fact label="Location" value={item.location} />{item.coach ? <Fact label="Coach" value={item.coach} /> : null}
            {item.categoryCode ? <Fact label="Category" value={categoryLabel(item.categoryCode)} /> : null}
            {item.source ? <Fact label="Check-in method" value={item.source === "QR" ? "Front desk QR" : item.source === "STAFF" ? "Staff check-in" : item.source} /> : null}
            {item.recordedBy ? <Fact label="Recorded by" value={item.recordedBy} /> : null}
            {item.sessionsDeducted !== null ? <Fact label="Sessions deducted" value={String(item.sessionsDeducted)} /> : null}
            {item.checkedInAt ? <Fact label="Checked in" value={new Date(item.checkedInAt).toLocaleString("en-GB", { timeZone: "Asia/Yangon" }) + " (Yangon)"} /> : null}
            {item.notes ? <Text style={a.muted}>{item.notes}</Text> : null}
            {item.package ? <PackageUsageCard item={item.package} /> : null}
            <Notice loading={detail.loading} error={detail.error} onRetry={detail.retry} />
            {detail.data ? <><Text style={a.title}>{item.kind === "course" ? "Course attendance summary" : "Attendance summary"}</Text>
             {detail.data.summary.recordedVisits !== undefined ? <><Fact label="Recorded visits" value={String(detail.data.summary.recordedVisits)} /><Fact label="Sessions used" value={String(detail.data.summary.sessionsUsed)} /></> : <><Fact label="Attended / completed scheduled" value={`${detail.data.summary.attended} / ${detail.data.summary.completedScheduled}`} /><Fact label="Attendance rate" value={detail.data.summary.percentage == null ? "Not available" : `${detail.data.summary.percentage}%`} /></>}
             <SessionTimeline items={detail.data.history} /></> : null}
          </> : null}
  </ContextSurface>;
}
function MemberAttendanceDetailBody({ item, detail }: { item: AttendanceRecord; detail: { data: AttendanceDetail | null; loading: boolean; error: string | null; retry: () => void } }) {
 const [expanded, setExpanded] = useState(false);
 const { t } = useLanguage();
 return <>
  <View style={{ gap: 12 }}><Text style={a.title}>{item.title}</Text><AttendanceStatusBadge status={item.status} /></View>
  <Fact label="Date & time" value={`${shortDate(item.date)} · ${item.time}`} />
  <Fact label="Location" value={item.location} />
  {item.coach ? <Fact label="Coach" value={item.coach} /> : null}
  {item.package ? <View style={{ backgroundColor: brand.goldSoft, borderRadius: 18, padding: 18, gap: 8 }}>
   {item.package.name !== item.title ? <Text style={a.factValue}>{item.package.name}</Text> : null}
   <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}><Text style={{ fontSize: 28, lineHeight: 36, color: brand.accent, fontWeight: '600' }}>{item.package.remaining}</Text><Text style={a.muted}>sessions left</Text></View>
   <View style={{ gap: 4 }}><Text style={a.muted}>Valid until</Text><Text translate={false} style={a.factValue}>{shortDate(item.package.expiryDate)}</Text></View>
  </View> : null}
  {item.sessionsDeducted !== null ? <Fact label="Sessions deducted" value={String(item.sessionsDeducted)} /> : null}
  {item.notes ? <Text style={a.muted}>{item.notes}</Text> : null}
  <Notice loading={detail.loading} error={detail.error} onRetry={detail.retry} />
  <SelectionPressable accessibilityRole="button" accessibilityLabel={t(expanded ? 'Less details' : 'More details')} accessibilityState={{ expanded }} onPress={() => setExpanded(value => !value)} restColor="#EEEBE3" style={{ minHeight: 48, padding: 14, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}><Text style={[a.factValue, { flex: 1 }]}>{expanded ? 'Less details' : 'More details'}</Text><Text translate={false} style={a.factValue}>{expanded ? '−' : '+'}</Text></SelectionPressable>
  {expanded ? <>
   {item.categoryCode ? <Fact label="Category" value={categoryLabel(item.categoryCode)} /> : null}
   {item.source ? <Fact label="Check-in method" value={item.source === 'QR' ? 'Front desk QR' : item.source === 'STAFF' ? 'Staff check-in' : item.source} /> : null}
   {item.recordedBy ? <Fact label="Recorded by" value={item.recordedBy} /> : null}
   {item.checkedInAt ? <Fact label="Checked in" value={new Date(item.checkedInAt).toLocaleString('en-GB', { timeZone: 'Asia/Yangon' }) + ' (Yangon)'} /> : null}
   {detail.data ? <>
    <Text style={a.title}>Attendance summary</Text>
    {detail.data.summary.recordedVisits !== undefined ? <><Fact label="Recorded visits" value={String(detail.data.summary.recordedVisits)} /><Fact label="Sessions used" value={String(detail.data.summary.sessionsUsed)} /></> : <><Fact label="Attended / completed scheduled" value={`${detail.data.summary.attended} / ${detail.data.summary.completedScheduled}`} /><Fact label="Attendance rate" value={detail.data.summary.percentage == null ? 'Not available' : `${detail.data.summary.percentage}%`} /></>}
    <SessionTimeline items={detail.data.history} />
   </> : null}
  </> : null}
 </>;
}
export function SessionTimeline({ items }: { items: AttendanceRecord[] }) {
  const recent = [...items].sort((x, y) => y.date.localeCompare(x.date)).slice(0, 12);
  return <View style={{ gap: 12 }}><Text style={a.title}>Recent session history</Text>{recent.map(r => <View key={`${r.kind}:${r.id}`} style={[a.fact, { borderLeftWidth: 2, paddingLeft: 14, borderLeftColor: brand.gold }]}><Text style={a.factValue}>{r.title}</Text><Text style={a.muted}>{shortDate(r.date)} · {r.time}</Text><AttendanceStatusBadge status={r.status} /></View>)}</View>;
}
export const a = StyleSheet.create({
  card: { padding: 18, gap: 12, borderRadius: 20, backgroundColor: brand.surface, borderWidth: 1, borderColor: brand.border },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { color: brand.ink, fontWeight: "700", fontSize: 18, lineHeight: 25 },
  heading: { color: brand.ink, fontWeight: "700", fontSize: 24, letterSpacing: -0.5 },
  kicker: { color: brand.accent, fontWeight: "700", fontSize: 10, letterSpacing: 1.5 },
  muted: { color: brand.muted, fontSize: 13, lineHeight: 20 },
  link: { color: brand.accent, fontWeight: "600", fontSize: 13 },
  badge: { alignSelf: "flex-start", borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7 },
  fact: { gap: 4, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: brand.border, paddingVertical: 10 },
  factValue: { color: brand.ink, fontSize: 15, fontWeight: "600", lineHeight: 22 },
  track: { height: 6, borderRadius: 3, backgroundColor: brand.border, overflow: "hidden" },
  fill: { height: 6, backgroundColor: brand.gold },
  scrim: { flex: 1, justifyContent: "flex-end", backgroundColor: "#17191C88" },
  sheet: { maxHeight: "88%", borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: brand.page, width: "100%", maxWidth: 600, alignSelf: "center" },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: brand.border, alignSelf: "center" },
  close: { minHeight: 44, minWidth: 44, justifyContent: "center", alignItems: "center" },
});
