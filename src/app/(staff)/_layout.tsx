import { useAuth } from "@/auth/auth-provider";
import { MemberNotificationProvider } from "@/notifications/provider";
import { PendingActionsProvider } from "@/activity/provider";
import { Stack } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';
import { brand } from '@/design/tokens';
import { TabNavigationProvider } from "@/components/shared/navigation-tab";
const mainScreens = new Set(['overview', 'calendar', 'bookings', 'attendance', 'finance', 'payments', 'more', 'management', 'profile']);
export default function StaffLayout() {
  const { user } = useAuth();
  const reduced = useReducedMotion();
  return <TabNavigationProvider key={user?.id}><MemberNotificationProvider><PendingActionsProvider><Stack screenOptions={({ route }) => ({ headerShown: false, animation: reduced ? 'none' : mainScreens.has(route.name) ? 'fade' : 'slide_from_right', animationTypeForReplace: 'push', contentStyle: { backgroundColor: brand.page } })} /></PendingActionsProvider></MemberNotificationProvider></TabNavigationProvider>;
}
