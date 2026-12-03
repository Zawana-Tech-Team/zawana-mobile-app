import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { useReducedMotion } from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";
import { pageEntrance } from "@/design/motion";
import { AppleIcon, GoogleIcon } from "./auth-icons";
import { AuthIcon, BrandLogo, PrimaryButton, authColors } from "./ui";
type AuthAction = "phone" | "google" | "apple" | "signup" | "help";
type GetStartedScreenProps = {
  onAction?: (action: AuthAction) => void;
  busy?: boolean;
  error?: string | null;
  appleAvailable?: boolean;
};
export function GetStartedScreen({
  onAction,
  busy = false,
  error,
  appleAvailable = false,
}: GetStartedScreenProps) {
  const inset = useSafeAreaInsets(),
    { height, fontScale } = useWindowDimensions(),
    reduced = useReducedMotion();
  const [help, setHelp] = useState(false);
  const action = (value: AuthAction) => {
    if (!busy) onAction?.(value);
  };
  return (
    <View style={s.root}>
      <ScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: inset.top + 10,
          paddingBottom: Math.max(20, inset.bottom + 8),
          width: "100%",
          maxWidth: 480,
          alignSelf: "center",
        }}
      >
        <Animated.View
          entering={reduced ? undefined : pageEntrance}
          style={[
            s.hero,
            { height: Math.min(290, Math.max(190, height * 0.29)) },
          ]}
          testID="welcome-hero"
        >
          <Image
            source={require("../../../assets/auth/welcome-building.png")}
            contentFit="cover"
            contentPosition="center"
            style={StyleSheet.absoluteFill}
            accessible={false}
          />
          <LinearGradient
            colors={["#25272015", "#25272005", "#25272080"]}
            style={StyleSheet.absoluteFill}
          />
          <View style={s.logo}>
            <BrandLogo size={70} />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Need help signing in"
            onPress={() => setHelp(true)}
            style={s.help}
          >
            <AuthIcon name="help" color={authColors.paper} size={23} />
          </Pressable>
          <View style={s.location}>
            <View style={s.dot} />
            <Text style={s.locationText}>YOUR PLACE TO PLAY</Text>
          </View>
          <View pointerEvents="none" style={s.court}>
            <Svg width="145" height="95" viewBox="0 0 145 95" fill="none">
              <Path
                d="m14 83 39-67h82L96 83H14Zm20-34h82M94 16 55 83"
                stroke="#F0D184"
                strokeWidth="1"
                opacity=".7"
              />
              <Path
                d="M8 74c33 14 62 8 83-48"
                stroke="#F7E9BD"
                strokeWidth="1.4"
                strokeDasharray="3 4"
              />
              <Circle cx="92" cy="24" r="4" fill="#E6BA51" />
            </Svg>
          </View>
        </Animated.View>
        <Animated.View
          entering={reduced ? undefined : pageEntrance.delay(90)}
          style={s.content}
        >
          <Text style={s.eyebrow}>THE ZAWANA</Text>
          <Text accessibilityRole="header" style={s.title}>
            {"Make time\nfor your game."}
          </Text>
          <Text style={s.body}>
            Courts, coaching and a community to come back to.
          </Text>
          <View style={{ gap: 14, marginTop: 26 }}>
            <PrimaryButton
              label="Continue with phone"
              accessibilityLabel="Continue with Phone Number"
              loading={busy}
              onPress={() => action("phone")}
              testID="continue-phone"
            />
            <View style={s.divider}>
              <View style={s.line} />
              <Text style={s.or}>OR CONTINUE WITH</Text>
              <View style={s.line} />
            </View>
            <View
              style={{
                flexDirection: fontScale > 1.4 ? "column" : "row",
                gap: 12,
              }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Continue with Google"
                accessibilityState={{ disabled: busy }}
                disabled={busy}
                onPress={() => action("google")}
                style={[s.social, busy && { opacity: 0.5 }]}
              >
                <GoogleIcon size={20} />
                <Text style={s.socialText}>Google</Text>
              </Pressable>
              {appleAvailable ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Continue with Apple"
                  accessibilityState={{ disabled: busy }}
                  disabled={busy}
                  onPress={() => action("apple")}
                  style={[s.social, busy && { opacity: 0.5 }]}
                >
                  <AppleIcon size={20} />
                  <Text style={s.socialText}>Apple</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
          {error ? (
            <Text accessibilityRole="alert" style={s.error}>
              {error}
            </Text>
          ) : null}
          <View style={s.join}>
            <Text style={s.body}>New to the club?</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sign up for ZAWANA"
              accessibilityState={{ disabled: busy }}
              disabled={busy}
              onPress={() => action("signup")}
              style={s.joinButton}
            >
              <Text style={s.joinText}>Create account</Text>
              <AuthIcon name="arrow" color={authColors.goldDark} size={16} />
            </Pressable>
          </View>
        </Animated.View>
      </ScrollView>
      <Modal
        transparent
        visible={help}
        animationType={reduced ? "none" : "fade"}
        onRequestClose={() => setHelp(false)}
      >
        <View
          style={[
            s.backdrop,
            { paddingTop: inset.top + 24, paddingBottom: inset.bottom + 24 },
          ]}
        >
          <View
            accessibilityViewIsModal
            style={[
              s.modal,
              { maxHeight: height - inset.top - inset.bottom - 48 },
            ]}
          >
            <ScrollView contentContainerStyle={{ padding: 26, gap: 20 }}>
              <AuthIcon name="help" size={30} color={authColors.goldDark} />
              <Text accessibilityRole="header" style={s.modalTitle}>
                Need a hand?
              </Text>
              <Text style={s.body}>
                Use your phone or an available sign-in provider. Choose Create
                account if you’re new. ZAWANA staff can help you recover an
                existing account through your usual support channel.
              </Text>
              <PrimaryButton
                label="Got it"
                arrow={false}
                onPress={() => setHelp(false)}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: authColors.paper },
  hero: {
    marginHorizontal: 14,
    borderRadius: 28,
    overflow: "hidden",
    backgroundColor: "#DDD7C9",
  },
  logo: {
    position: "absolute",
    top: 16,
    left: 16,
    width: 78,
    height: 78,
    borderRadius: 22,
    backgroundColor: authColors.paper,
    alignItems: "center",
    justifyContent: "center",
  },
  help: {
    position: "absolute",
    top: 16,
    right: 12,
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  court: { position: "absolute", right: 4, bottom: 5 },
  location: {
    position: "absolute",
    left: 22,
    bottom: 24,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: "#E6BA51" },
  locationText: {
    color: "#FFFFFF",
    fontSize: 8,
    fontWeight: "600",
    letterSpacing: 1.5,
  },
  content: { paddingHorizontal: 26, paddingTop: 26 },
  eyebrow: {
    fontSize: 9,
    fontWeight: "600",
    letterSpacing: 2,
    color: authColors.goldDark,
    marginBottom: 12,
  },
  title: {
    fontSize: 38,
    lineHeight: 43,
    fontWeight: "600",
    letterSpacing: -1.6,
    color: authColors.navy,
  },
  body: {
    fontSize: 14,
    lineHeight: 22,
    color: authColors.muted,
    marginTop: 10,
  },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginVertical: 2,
  },
  line: { height: 1, backgroundColor: authColors.outline, flex: 1 },
  or: {
    color: authColors.muted,
    fontSize: 8,
    letterSpacing: 1.2,
    fontWeight: "500",
  },
  social: {
    flex: 1,
    minHeight: 52,
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: authColors.outline,
    borderRadius: 17,
    paddingVertical: 12,
    paddingHorizontal: 18,
  },
  socialText: {
    fontSize: 14,
    fontWeight: "500",
    color: authColors.navy,
    flexShrink: 1,
  },
  join: {
    marginTop: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: 7,
  },
  joinButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 10,
  },
  joinText: { fontSize: 14, fontWeight: "600", color: authColors.goldDark },
  error: {
    color: authColors.error,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 16,
  },
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    backgroundColor: "#24271F66",
  },
  modal: {
    width: "100%",
    maxWidth: 390,
    borderRadius: 28,
    backgroundColor: authColors.paper,
    overflow: "hidden",
  },
  modalTitle: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: "600",
    color: authColors.navy,
    letterSpacing: -0.5,
  },
});
