import { useState, type ReactNode } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { useReducedMotion } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { pageEntrance } from "@/design/motion";
import { PrimaryButton } from "./auth-button";
import { ProgressIndicator } from "./auth-feedback";
import { AuthIcon } from "./auth-icon";
import { AuthScene, type AuthSceneKind } from "./auth-scene";
import { authColors, authText } from "./tokens";
type AuthVariant = "photo" | "plain";
export type AuthLayoutProps = {
  children: ReactNode;
  title?: string;
  description?: string;
  centered?: boolean;
  onBack?: () => void;
  onHelp?: () => void;
  variant?: AuthVariant;
  progress?: { step: number; total?: number };
  logoSize?: number;
  contentStyle?: StyleProp<ViewStyle>;
  footer?: ReactNode;
  testID?: string;
  childrenSpacing?: number;
  scene?: AuthSceneKind;
  eyebrow?: string;
  action?: ReactNode;
  busy?: boolean;
};
export function AuthBackground({
  variant = "plain",
}: {
  variant?: AuthVariant;
}) {
  return (
    <View
      pointerEvents="none"
      accessible={false}
      style={StyleSheet.absoluteFill}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 390 844"
        preserveAspectRatio="none"
      >
        <Path
          d="M390 0H250C312 48 350 119 390 170Z"
          fill="#F0E9DA"
          opacity={variant === "photo" ? 0.7 : 0.4}
        />
      </Svg>
    </View>
  );
}
export function AuthHeader({
  onBack,
  onHelp,
  busy = false,
}: {
  onBack?: () => void;
  onHelp: () => void;
  busy?: boolean;
}) {
  return (
    <View style={s.header}>
      {onBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          disabled={busy}
          accessibilityState={{ disabled: busy }}
          onPress={() => {
            Keyboard.dismiss();
            onBack();
          }}
          style={s.headerButton}
          testID="auth-back"
        >
          <AuthIcon name="back" size={21} />
        </Pressable>
      ) : (
        <View style={s.headerButton} />
      )}
      <Text style={s.wordmark}>THE ZAWANA</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Get help with your account"
        onPress={() => {
          Keyboard.dismiss();
          onHelp();
        }}
        style={s.headerButton}
        testID="auth-help"
      >
        <AuthIcon name="help" size={21} color={authColors.muted} />
      </Pressable>
    </View>
  );
}
export function AuthLayout({
  children,
  title,
  description,
  centered = false,
  onBack,
  onHelp,
  variant = "plain",
  progress,
  contentStyle,
  footer,
  testID,
  childrenSpacing = 26,
  scene = "phone",
  eyebrow = "YOUR CLUB. YOUR NEXT CHAPTER.",
  action,
  busy = false,
}: AuthLayoutProps) {
  const insets = useSafeAreaInsets(),
    { height, fontScale } = useWindowDimensions(),
    reduced = useReducedMotion();
  const [helpVisible, setHelpVisible] = useState(false);
  return (
    <View style={s.root}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={s.keyboard}
      >
        <View style={[s.screen, { paddingTop: insets.top }]} testID={testID}>
          <AuthBackground variant={variant} />
          <AuthHeader
            onBack={onBack}
            onHelp={onHelp ?? (() => setHelpVisible(true))}
            busy={busy}
          />
          <ScrollView
            bounces={false}
            showsVerticalScrollIndicator
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={
              Platform.OS === "ios" ? "interactive" : "on-drag"
            }
            contentContainerStyle={s.scroll}
          >
            <Animated.View
              entering={reduced ? undefined : pageEntrance}
              style={[s.content, contentStyle]}
            >
              <AuthScene
                kind={scene}
                compact={height < 720 || fontScale > 1.3 || !!progress}
              />
              {progress ? (
                <ProgressIndicator
                  step={progress.step}
                  total={progress.total}
                  style={{ marginBottom: 20 }}
                />
              ) : (
                <Text style={[s.eyebrow, centered && s.centered]}>
                  {eyebrow}
                </Text>
              )}
              {title ? (
                <Text
                  accessibilityRole="header"
                  style={[authText.title, centered && s.centered]}
                >
                  {title}
                </Text>
              ) : null}
              {description ? (
                <Text
                  style={[authText.body, s.description, centered && s.centered]}
                >
                  {description}
                </Text>
              ) : null}
              <View
                style={{
                  marginTop: title || description ? childrenSpacing : 0,
                }}
              >
                {children}
              </View>
            </Animated.View>
            {footer ? <View style={s.footer}>{footer}</View> : null}
          </ScrollView>
          {action ? (
            <View
              style={[
                s.action,
                { paddingBottom: Math.max(14, insets.bottom + 8) },
              ]}
            >
              {action}
            </View>
          ) : (
            <View style={{ height: Math.max(18, insets.bottom) }} />
          )}
        </View>
      </KeyboardAvoidingView>
      {helpVisible ? (
        <Modal
          transparent
          visible
          animationType={reduced ? "none" : "fade"}
          onRequestClose={() => setHelpVisible(false)}
        >
          <View
            style={[
              s.backdrop,
              {
                paddingTop: insets.top + 24,
                paddingBottom: insets.bottom + 24,
              },
            ]}
          >
            <View
              accessibilityViewIsModal
              onAccessibilityEscape={() => setHelpVisible(false)}
              style={[
                s.modal,
                { maxHeight: height - insets.top - insets.bottom - 48 },
              ]}
            >
              <ScrollView
                contentContainerStyle={{ padding: 26, gap: 20 }}
                keyboardShouldPersistTaps="handled"
              >
                <AuthIcon name="help" color={authColors.goldDark} size={30} />
                <Text accessibilityRole="header" style={authText.title}>
                  Need a hand?
                </Text>
                <Text style={authText.body}>
                  Check your phone number and that you can receive SMS messages.
                  For help recovering your account, contact ZAWANA staff through
                  your usual support channel.
                </Text>
                <PrimaryButton
                  label="Got it"
                  arrow={false}
                  onPress={() => setHelpVisible(false)}
                />
              </ScrollView>
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}
const s = StyleSheet.create({
  root: { flex: 1, alignItems: "center", backgroundColor: authColors.paper },
  keyboard: { flex: 1, width: "100%", maxWidth: 480 },
  screen: { flex: 1, overflow: "hidden", backgroundColor: authColors.paper },
  header: {
    height: 60,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  wordmark: {
    fontSize: 11,
    letterSpacing: 2.2,
    fontWeight: "700",
    color: authColors.navy,
  },
  scroll: { flexGrow: 1, paddingBottom: 18 },
  content: { paddingHorizontal: 26, paddingTop: 4 },
  eyebrow: {
    fontSize: 9,
    lineHeight: 15,
    letterSpacing: 1.8,
    fontWeight: "600",
    color: authColors.goldDark,
    marginTop: 14,
    marginBottom: 12,
  },
  centered: { textAlign: "center" },
  description: { marginTop: 10 },
  footer: { paddingHorizontal: 26, paddingTop: 28, marginTop: "auto" },
  action: {
    paddingHorizontal: 24,
    paddingTop: 14,
    gap: 10,
    borderTopWidth: 1,
    borderColor: "#E9E8DF",
    backgroundColor: authColors.paper,
  },
  backdrop: {
    flex: 1,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#24271F66",
  },
  modal: {
    width: "100%",
    maxWidth: 390,
    borderRadius: 28,
    backgroundColor: authColors.paper,
    overflow: "hidden",
  },
});
