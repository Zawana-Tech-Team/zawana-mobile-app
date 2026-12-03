import { router } from "expo-router";
import { useState } from "react";
import { Keyboard, Pressable, StyleSheet, Text, View } from "react-native";

import { useAuth } from "@/auth/auth-provider";
import { useRegistrationDraft } from "@/auth/registration-draft";
import { isEmail } from "@/auth/validation";
import { useFormTask } from "@/hooks/use-form-task";
import {
  AuthTextInput,
  AuthErrorMessage,
  AuthIcon,
  AuthLayout,
  PasswordInput,
  PrimaryButton,
  authColors,
} from "../ui";

export function PasswordScreen() {
  const auth = useAuth();
  const { draft, update } = useRegistrationDraft();
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const task = useFormTask();
  const submit = () =>
    task.run(async () => {
      Keyboard.dismiss();
      if (!isEmail(draft.email))
        throw new Error("Return to Sign In and enter your email address.");
      if (!password) throw new Error("Enter your password.");
      try {
        const status = await auth.signIn(draft.email, password, remember);
        if (status === "profile-required") router.replace("/create-account");
        else if (status === "registration-password-required")
          router.replace("/set-password");
        else if (status !== "authenticated")
          throw new Error(
            "Your session could not be validated. Please try again.",
          );
      } finally {
        setPassword("");
      }
    });
  return (
    <AuthLayout
      title="Good to see you."
      scene="password"
      eyebrow="YOUR ACCOUNT"
      busy={task.loading}
      action={
        <PrimaryButton
          label="Sign In"
          onPress={submit}
          loading={task.loading}
          testID="password-submit"
        />
      }
      description={
        auth.linking
          ? "Enter your existing account email and password to explicitly link this verified identity."
          : draft.email
            ? `Enter the password for ${draft.email}.`
            : "Enter your account password to continue."
      }
      onBack={() => {
        setPassword("");
        router.back();
      }}
      variant="photo"
      testID="password-screen"
    >
      {auth.linking && (
        <AuthTextInput
          label="Existing account email"
          value={draft.email}
          onChangeText={(email) => update({ email })}
          keyboardType="email-address"
          autoCapitalize="none"
        />
      )}
      <PasswordInput
        label="Password"
        value={password}
        onChangeText={setPassword}
        editable={!task.loading}
        onSubmitEditing={submit}
        testID="sign-in-password"
      />
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/recover")}
        style={styles.forgot}
      >
        <Text style={styles.link}>Forgot password?</Text>
      </Pressable>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: remember }}
        aria-checked={remember}
        accessibilityLabel="Remember this device"
        onPress={() => setRemember(!remember)}
        style={styles.remember}
      >
        <View
          style={[
            styles.checkbox,
            remember && { backgroundColor: authColors.gold },
          ]}
        >
          {remember ? (
            <AuthIcon name="check" color={authColors.navy} size={20} />
          ) : null}
        </View>
        <Text style={styles.body}>Remember this device</Text>
      </Pressable>
      <AuthErrorMessage message={task.error} />
    </AuthLayout>
  );
}
const styles = StyleSheet.create({
  forgot: { alignItems: "flex-end", minHeight: 48, justifyContent: "center" },
  link: {
    color: authColors.goldDark,
    fontWeight: "600",
    fontSize: 14,
  },
  remember: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    minHeight: 48,
    marginBottom: 19,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: authColors.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  body: { color: authColors.muted, fontSize: 14 },
});
