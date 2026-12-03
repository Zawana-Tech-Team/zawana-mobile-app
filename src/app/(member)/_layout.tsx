import { PendingActionsProvider } from "@/activity/provider";
import { MemberNotificationProvider } from "@/notifications/provider";
import { useAuth } from "@/auth/auth-provider";
import { BookingProvider } from "@/booking/provider";
import { useReducedMotion } from "react-native-reanimated";
import { Stack } from "expo-router";
import { TabNavigationProvider } from "@/components/shared/navigation-tab";
const mainScreens = new Set(['home', 'services', 'bookings/index', 'attendance', 'membership', 'profile']);
export default function MemberLayout() {
  const { user } = useAuth();
  const reducedMotion = useReducedMotion();
  return (
    <TabNavigationProvider key={user?.id}><MemberNotificationProvider key={user?.id}><PendingActionsProvider><BookingProvider key={user?.id}>
      <Stack
        screenOptions={({ route }) => ({
          headerShown: false,
          animation: reducedMotion ? "none" : mainScreens.has(route.name) ? "fade" : "slide_from_right",
          animationTypeForReplace: "push",
          contentStyle: { backgroundColor: "#FFFEFC" },
        })}
      />
    </BookingProvider></PendingActionsProvider></MemberNotificationProvider></TabNavigationProvider>
  );
}
