import { LocalizedText as Text } from "@/localization/provider";
import { useState } from "react";
import { router } from "expo-router";
import { StyleSheet,  View} from "react-native";
import { useBooking } from "@/booking/provider";
import { dateLabel, money, total } from "@/booking/domain";
import { sanitizeAuthError } from "@/auth/errors";
import { StepProgress } from "./flow-ui";
import { RentalAction } from './rental-presentation';
import { ReviewLocationPreview } from './review-location-preview';
import {
  Body,
  Feedback,
  Frame,
  Heading,
  LinkButton,
  PaymentNotice,
  colors,
  ui,
} from "./ui";
export function ReviewScreen() {
  const booking = useBooking(),
    [error, setError] = useState<string | null>(null);
  const groups = [...new Map(booking.slots.map(slot => [`${slot.date}:${slot.courtId}`, booking.slots.filter(s => s.date === slot.date && s.courtId === slot.courtId)] as const)).values()].sort((a, b) => a[0].date.localeCompare(b[0].date) || a[0].courtName.localeCompare(b[0].courtName, undefined, { numeric: true }));
  const submit = () => {
    setError(null);
    void booking
      .submit()
      .then((result) =>
        router.replace({
          pathname: "/(member)/book/confirmation",
          params: { id: result.booking.id },
        }),
      )
      .catch((failure) => setError(sanitizeAuthError(failure).message));
  };
  return (
    <Frame
      title="Review Booking"
      testID="booking-review"
      actionLabel={
        booking.pending ? "Check Reservation Status" : "Confirm simulated payment & booking"
      }
      action={submit}
      actionControl={<RentalAction label={booking.pending ? 'Check Reservation Status' : 'Confirm simulated payment & booking'} step={4} onPress={submit} busy={booking.busy} disabled={booking.restoring || (!booking.slots.length && !booking.pending)} testID="booking-primary" />}
      busy={booking.busy}
      actionSummary={booking.slots.length ? <View style={[ui.between, { paddingBottom: 12 }]}><Text style={styles.detail}>{booking.slots.length} court-hour{booking.slots.length === 1 ? '' : 's'}</Text><Text style={styles.totalText}>{money(total(booking.slots))}</Text></View> : null}
      disabled={
        booking.restoring || (!booking.slots.length && !booking.pending)
      }
    >
      <StepProgress compact steps={["Dates", "Time", "Floor", "Courts", "Review"]} current={4} />
      <ReviewLocationPreview slots={booking.slots} />
      {!booking.busy && !booking.pending ? <RentalAction secondary label="Add another booking" step={0} onPress={() => router.push('/(member)/book/dates')} testID="review-add-another" /> : null}
      <View style={ui.card}>
        <View style={ui.between}>
          <Heading>Sessions</Heading>
        </View>
        {booking.pending ? (
          <Body>
            Your reservation is being checked. Your selection is kept until its
            outcome is known.
          </Body>
        ) : null}
        <View style={styles.sessions}>
          {groups.map((group, groupIndex) => <View key={`${group[0].date}:${group[0].courtId}`} style={[{ paddingVertical: 16, gap: 10 }, groupIndex > 0 && styles.divider]}>
            {groupIndex === 0 || groups[groupIndex - 1][0].date !== group[0].date ? <Text style={styles.date}>{dateLabel(group[0].date)}</Text> : null}<Text style={styles.detail}>{group[0].courtName}</Text>
            {group.map(slot => {
              const index = booking.slots.findIndex(s => s.id === slot.id);
              return <View key={slot.id} testID={`review-session-${slot.id}`} style={{ gap: 6 }}>
                <View style={[ui.between, { flexWrap: 'wrap', gap: 6 }]}><Text style={styles.detail}>{slot.time}</Text><Text style={styles.price}>{money(slot.price)}</Text></View>
                {!booking.busy && !booking.pending ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}><LinkButton label="Edit" accessibilityLabel={`Edit session ${index + 1}`} onPress={() => router.push({ pathname: '/(member)/book/dates', params: { editId: slot.id } })} /><LinkButton label="Remove" accessibilityLabel={`Remove session ${index + 1}`} onPress={() => booking.remove(slot.id)} /></View> : null}
              </View>;
            })}
          </View>)}
        </View>
        {!booking.slots.length && !booking.pending ? (
          <LinkButton
            label="Choose courts and times"
            onPress={() => router.replace("/(member)/book/dates")}
          />
        ) : null}
        {booking.notes ? (
          <View style={styles.notes}>
            <Text style={ui.small}>Special request</Text>
            <Text style={styles.detail}>{booking.notes}</Text>
          </View>
        ) : null}
      </View>
      <PaymentNotice />
      <Feedback error={error} />
      {error && !booking.pending ? (
        <LinkButton
          label="Review selected slots"
          onPress={() => router.replace("/(member)/book/times")}
        />
      ) : null}
    </Frame>
  );
}
const styles = StyleSheet.create({
  sessions: {
    borderWidth: 1,
    borderColor: "#EEF0F5",
    borderRadius: 13,
    paddingHorizontal: 12,
  },
  divider: { borderTopWidth: 1, borderColor: "#EEF0F5" },
  date: { fontSize: 14, fontWeight: "700", color: colors.navy },
  detail: { fontSize: 13, lineHeight: 20, color: colors.muted },
  price: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.navy,
    paddingTop: 4,
  },
  totalText: { fontSize: 19, fontWeight: "700", color: colors.navy },
  notes: { gap: 5, paddingTop: 6 },
});
