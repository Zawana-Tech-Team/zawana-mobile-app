import { useCallback } from "react";
import { useFocusEffect } from "expo-router";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import Animated, {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { AuthIcon, type AuthIconName } from "./auth-icon";
import { authColors } from "./tokens";
export type AuthSceneKind =
  | "phone"
  | "code"
  | "password"
  | "profile"
  | "recovery";
const icons: Record<AuthSceneKind, AuthIconName> = {
  phone: "phone",
  code: "check",
  password: "lock",
  profile: "person",
  recovery: "lock",
};
/** A small court illustration ties each account step to the club. Entirely decorative. */
export function AuthScene({
  kind = "phone",
  compact = false,
}: {
  kind?: AuthSceneKind;
  compact?: boolean;
}) {
  const reduced = useReducedMotion(),
    drift = useSharedValue(0);
  useFocusEffect(
    useCallback(() => {
      if (!reduced)
        drift.set(
          withRepeat(
            withTiming(1, {
              duration: 2600,
              easing: Easing.inOut(Easing.sin),
              reduceMotion: ReduceMotion.System,
            }),
            -1,
            true,
          ),
        );
      return () => cancelAnimation(drift);
    }, [drift, reduced]),
  );
  const float = useAnimatedStyle(() => ({
    transform: [
      { translateY: -6 * drift.get() },
      { rotate: `${-7 + drift.get() * 5}deg` },
    ],
  }));
  return (
    <View
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[s.scene, compact && { height: 96 }]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 340 140" fill="none">
        <Circle cx="174" cy="70" r="63" fill="#F0E9DA" />
        <Path
          d="M24 115 113 21h193l-89 94H24Z"
          stroke="#D7D1C4"
          strokeWidth="1.2"
        />
        <Path
          d="m39 99 59-62h177l-59 62H39Zm33-31h177M148 37l-59 62m134-62-59 62"
          stroke="#D7D1C4"
        />
        <Path
          d="M35 103c75 36 149 25 203-54"
          stroke={authColors.gold}
          strokeWidth="1.5"
          strokeDasharray="4 5"
        />
        <Circle cx="35" cy="103" r="4" fill={authColors.gold} />
        <Circle cx="280" cy="41" r="3" fill="#C7BDA7" />
      </Svg>
      <Animated.View style={[s.medallion, float]}>
        <AuthIcon name={icons[kind]} size={34} color={authColors.navy} />
        <View style={s.spark}>
          <AuthIcon
            name={kind === "code" ? "phone" : "check"}
            size={13}
            color={authColors.navy}
          />
        </View>
      </Animated.View>
    </View>
  );
}
const s = StyleSheet.create({
  scene: {
    height: 134,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  medallion: {
    position: "absolute",
    width: 76,
    height: 84,
    borderRadius: 25,
    backgroundColor: "#FFFEFC",
    borderWidth: 1,
    borderColor: "#E4DDCE",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 8px 20px #302A1210",
  },
  spark: {
    position: "absolute",
    right: -8,
    bottom: 2,
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: authColors.gold,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: authColors.paper,
  },
});
