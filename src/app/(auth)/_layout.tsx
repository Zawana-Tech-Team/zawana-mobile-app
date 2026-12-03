import { authColors } from '@/components/auth/ui/tokens';
import { Stack } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';

export default function AuthenticationLayout() {
  const reduced = useReducedMotion();
  return <Stack screenOptions={{ headerShown: false, animation: reduced ? 'none' : 'slide_from_right', contentStyle: { backgroundColor: authColors.paper } }} />;
}
