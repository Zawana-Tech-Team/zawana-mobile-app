import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Keyboard, Pressable, StyleSheet, Text, View } from "react-native";

import { useRegistrationDraft } from "@/auth/registration-draft";
import { useAuth } from "@/auth/auth-provider";
import { useFormTask } from "@/hooks/use-form-task";
import { isEmail, isPhone, normalizePhone } from "@/auth/validation";
import {
  AuthErrorMessage,
  AuthLayout,
  AuthTextInput,
  FooterServices,
  PrimaryButton,
  authColors,
} from "../ui";

export function IdentifierScreen({ signup = false }: { signup?: boolean }) {
  const { draft, update } = useRegistrationDraft();
  const auth = useAuth();
  const task = useFormTask();
  const params = useLocalSearchParams<{ channel?: string }>();
  const [channel, setChannel] = useState<"phone" | "email">(
    params.channel === "email" ? "email" : "phone",
  );
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const title = signup ? "Join the club." : "Welcome back.";
  const submit = () =>
    task.run(async () => {
      Keyboard.dismiss();
      setError(null);
      if (channel === "phone") {
        const normalized = normalizePhone(phone);
        if (!isPhone(normalized)) {
          setError("Enter a valid Myanmar mobile phone number.");
          return;
        }
        update({ phone: normalized });
        const status = await auth.sendPhoneOtp(
          normalized,
          signup ? "signup" : "signin",
        );
        if (status === null) router.push("/verify");
        else if (status === "profile-required")
          router.replace("/create-account");
        else if (status === "link-required")
          throw new Error(
            "This phone number has conflicting account details. Contact ZAWANA support.",
          );
        else if (status === "registration-password-required")
          router.replace("/set-password");
        else if (status !== "authenticated")
          throw new Error(
            "ZAWANA could not validate the verified phone session. Please retry.",
          );
        return;
      }
      if (!isEmail(draft.email)) {
        setError("Enter a valid email address.");
        return;
      }
      const existing = await auth.api.accountCheck({
        email: draft.email.trim().toLowerCase(),
      });
      if (signup && existing.emailExists)
        throw new Error(
          "This email already has a ZAWANA account. Sign in instead.",
        );
      if (!signup && !existing.emailExists)
        throw new Error(
          "No ZAWANA account uses this email. Create an account first.",
        );
      router.push(signup ? "/profile-setup" : "/password");
    });
  return (
    <AuthLayout
      title={title}
      description={
        channel === "phone"
          ? "Enter your number. We’ll send an SMS code."
          : signup
            ? "Start with your email, then add your details."
            : "Use the email linked to your ZAWANA account."
      }
      scene={channel === "phone" ? "phone" : "password"}
      eyebrow={signup ? "CREATE AN ACCOUNT" : "SIGN IN"}
      busy={task.loading}
      action={
        <PrimaryButton
          label={channel === "phone" ? "Send Verification Code" : "Continue"}
          onPress={submit}
          loading={task.loading}
          testID="identifier-submit"
        />
      }
      variant="photo"
      onBack={() => {
        void auth
          .cancelPhoneOtp()
          .catch(() =>
            task.setError("Could not clear verification. Please retry."),
          );
        router.back();
      }}
      footer={<FooterServices />}
      testID={signup ? "sign-up-screen" : "sign-in-screen"}
    >
      {channel === "phone" ? (
        <Text style={styles.fieldLabel}>Mobile number</Text>
      ) : null}
      {channel === "phone" ? (
        <View style={styles.phoneRow}>
          <View
            accessibilityLabel="Myanmar country calling code +95"
            style={styles.country}
          >
            <View style={styles.flag}>
              <View style={{ flex: 1, backgroundColor: "#FECB00" }} />
              <View style={{ flex: 1, backgroundColor: "#34B233" }} />
              <View style={{ flex: 1, backgroundColor: "#EA2839" }} />
            </View>
            <Text style={styles.countryText}>+95</Text>
          </View>
          <AuthTextInput
            style={{ flex: 1 }}
            value={phone}
            editable={!task.loading}
            onChangeText={(value) => {
              setPhone(value);
              setError(null);
            }}
            placeholder="9 421 234 567"
            accessibilityLabel="Phone number"
            keyboardType="phone-pad"
            autoComplete="tel-national"
            maxLength={20}
            onSubmitEditing={submit}
            testID="phone-input"
          />
        </View>
      ) : (
        <AuthTextInput
          editable={!task.loading}
          value={draft.email}
          onChangeText={(email) => update({ email })}
          label="Email address"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          maxLength={254}
          onSubmitEditing={submit}
          testID="email-input"
        />
      )}
      <AuthErrorMessage message={error ?? task.error} />
      <Pressable
        accessibilityRole="button"
        disabled={task.loading}
        onPress={() =>
          void task.run(async () => {
            await auth.cancelPhoneOtp();
            setChannel(channel === "phone" ? "email" : "phone");
            setError(null);
          })
        }
        style={styles.alternative}
      >
        <Text style={styles.link}>
          {channel === "phone"
            ? signup
              ? "Continue with email"
              : "Use your existing email account"
            : "Use phone number"}
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        disabled={task.loading}
        onPress={() =>
          void task.run(async () => {
            await auth.cancelPhoneOtp();
            router.replace({
              pathname: signup ? "/sign-in" : "/sign-up",
              params: { channel },
            });
          })
        }
        style={styles.alternative}
      >
        <Text style={{ color: authColors.muted, fontSize: 13 }}>
          {signup
            ? "Already a member? Sign in"
            : "New to ZAWANA? Create account"}
        </Text>
      </Pressable>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  fieldLabel: {
    color: authColors.navy,
    fontSize: 13,
    fontWeight: "500",
    marginBottom: 9,
  },
  phoneRow: { flexDirection: "row", gap: 10, marginBottom: 8 },
  country: {
    borderWidth: 1,
    borderColor: authColors.outline,
    borderRadius: 16,
    minHeight: 60,
    paddingHorizontal: 12,
    flexDirection: "row",
    gap: 9,
    alignItems: "center",
    backgroundColor: "#FFFFFFD9",
  },
  flag: { width: 24, height: 24, borderRadius: 12, overflow: "hidden" },
  countryText: { fontSize: 17, color: authColors.navy },
  alternative: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    marginTop: 12,
  },
  link: {
    color: authColors.goldDark,
    fontSize: 14,
    fontWeight: "600",
  },
});
