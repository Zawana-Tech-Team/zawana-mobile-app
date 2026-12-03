import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { AuthIcon, type AuthIconName } from "./auth-icon";
import { authColors } from "./tokens";
export type PrimaryButtonProps = {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  arrow?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  testID?: string;
};
type ButtonProps = PrimaryButtonProps & {
  secondary?: boolean;
  icon?: AuthIconName;
};
function AuthButton({
  label,
  onPress,
  loading = false,
  disabled = false,
  arrow = true,
  style,
  accessibilityLabel,
  testID,
  secondary,
  icon,
}: ButtonProps) {
  const scale = useSharedValue(1),
    reduced = useReducedMotion(),
    unavailable = disabled || loading;
  const motion = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));
  const press = (down: boolean) => {
    if (!reduced)
      scale.set(
        withTiming(down ? 0.98 : 1, {
          duration: down ? 100 : 180,
          reduceMotion: ReduceMotion.System,
        }),
      );
  };
  return (
    <Animated.View style={motion}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ disabled: unavailable, busy: loading }}
        disabled={unavailable}
        onPress={onPress}
        onPressIn={() => press(true)}
        onPressOut={() => press(false)}
        testID={testID}
        style={[
          s.button,
          secondary && s.secondary,
          unavailable && { opacity: 0.5 },
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={authColors.navy} />
        ) : icon ? (
          <AuthIcon name={icon} size={20} />
        ) : null}
        <Text style={[s.label, secondary && s.secondaryLabel]}>{label}</Text>
        {arrow && !secondary && !loading ? (
          <View style={s.arrow}>
            <AuthIcon name="arrow" color={authColors.paper} size={18} />
          </View>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}
export function PrimaryButton(props: PrimaryButtonProps) {
  return <AuthButton {...props} />;
}
type SecondaryButtonProps = Omit<PrimaryButtonProps, "arrow"> & {
  icon?: AuthIconName;
};
export function SecondaryButton(props: SecondaryButtonProps) {
  return <AuthButton {...props} secondary arrow={false} />;
}
const s = StyleSheet.create({
  button: {
    minHeight: 56,
    borderRadius: 18,
    paddingLeft: 22,
    paddingRight: 12,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    backgroundColor: authColors.gold,
  },
  label: {
    fontSize: 16,
    lineHeight: 23,
    fontWeight: "600",
    color: authColors.navy,
    textAlign: "center",
    flex: 1,
  },
  arrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: authColors.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  secondary: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: authColors.outline,
    paddingHorizontal: 20,
  },
  secondaryLabel: { fontSize: 15 },
});
