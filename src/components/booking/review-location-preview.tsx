import { LocalizedText as Text } from "@/localization/provider";
import { useCallback } from 'react';
import { StyleSheet,  View} from 'react-native';
import { useAuth } from '@/auth/auth-provider';
import { useResource } from '@/booking/use-resource';
import type { Court, Slot } from '@/booking/types';
import { brand } from '@/design/tokens';
import { BuildingIllustration } from './building-illustration';
import { CourtSurface } from './court-plan';
import { bookingFloors, courtsOnFloor } from './court-presentation';
import { Feedback } from './ui';

const stayOnReview = () => {};

/** Read-only location preview; court IDs and floor metadata come from the server. */
export function ReviewLocationPreview({ slots, courts: knownCourts }: { slots: Pick<Slot, 'courtId' | 'date'>[]; courts?: Court[] }) {
  const { api, user } = useAuth();
  const date = slots[0]?.date ?? '';
  const location = useResource(
    useCallback((signal: AbortSignal) => api.getCourtAvailability(date, { signal }), [api, date]),
    `${user?.id}:review-location:${date}`,
    !!date && !knownCourts,
  );
  const selectedIds = new Set(slots.map(slot => slot.courtId));
  const courts = knownCourts ?? location.data?.courts ?? [];
  const floors = bookingFloors.filter(floor => courtsOnFloor(courts, floor).some(court => selectedIds.has(court.id)));

  if (!slots.length) return null;
  return <View style={s.preview} testID="review-location-preview">
    <Text accessibilityRole="header" style={s.heading}>Your courts</Text>
    <Feedback loading={location.loading} loadingLabel="Loading court preview…" error={location.error} onRetry={location.retry} />
    {floors.map(floor => <View key={floor} style={s.floor} testID={`review-floor-${floor === '2nd Floor' ? 2 : 6}`}>
      <Text style={s.floorName}>{floor}</Text>
      <View style={s.layout}>
        <View style={s.building}><BuildingIllustration floor={floor} zooming={false} onEntered={stayOnReview} /></View>
        <View style={s.courts}>
          {courtsOnFloor(courts, floor).map(court => {
            const selected = selectedIds.has(court.id);
            return <View key={court.id} accessible accessibilityLabel={`${court.name}, ${floor}, ${selected ? 'selected' : 'not selected'}`} testID={`review-court-${court.id}`} style={[s.court, selected ? s.selected : s.unselected]}>
              <CourtSurface floor={floor} />
              <Text style={[s.courtName, selected && s.selectedName]}>{court.name}</Text>
              {selected ? <Text style={s.check}>✓</Text> : null}
            </View>;
          })}
        </View>
      </View>
    </View>)}
  </View>;
}

const s = StyleSheet.create({
  preview: { gap: 14 },
  heading: { fontSize: 18, fontWeight: '700', color: brand.navy },
  floor: { borderWidth: 1, borderColor: brand.border, borderRadius: 18, padding: 12, gap: 10, backgroundColor: brand.surface },
  floorName: { fontSize: 13, fontWeight: '700', color: brand.navy },
  layout: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  building: { width: '30%', maxWidth: 110 },
  courts: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 4, alignItems: 'flex-start' },
  court: { flexBasis: '21%', flexGrow: 1, maxWidth: '24%', padding: 3, borderWidth: 2, borderColor: 'transparent', borderRadius: 7, gap: 4, alignItems: 'center' },
  selected: { borderColor: brand.gold, backgroundColor: brand.goldSoft },
  unselected: { opacity: .4 },
  courtName: { fontSize: 10, lineHeight: 14, textAlign: 'center', color: brand.muted },
  selectedName: { color: brand.navy, fontWeight: '700' },
  check: { fontSize: 12, fontWeight: '800', color: brand.accent },
});
