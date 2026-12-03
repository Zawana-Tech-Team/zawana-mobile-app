import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { SelectionPressable } from "@/components/booking/selection-pressable";

import { useRegistrationDraft } from "@/auth/registration-draft";
import { setPendingProfilePhoto } from "@/auth/profile-photo";
import { useFormTask } from "@/hooks/use-form-task";
import {
  AuthErrorMessage,
  AuthIcon,
  AuthLayout,
  PrimaryButton,
  authColors,
  type AuthIconName,
} from "../ui";

const interests: { label: string; icon: AuthIconName }[] = [
  { label: "Badminton", icon: "badminton" },
  { label: "Gym & Fitness", icon: "dumbbell" },
  { label: "Coaching", icon: "person" },
  { label: "Physiotherapy", icon: "heart" },
  { label: "Sports Retail", icon: "retail" },
  { label: "Café", icon: "cafe" },
];
export function ProfileSetupScreen() {
  const { draft, update } = useRegistrationDraft();
  const task = useFormTask();
  const [photoUri, setPhotoUri] = useState(draft.avatarUri ?? null);
  const pick = () =>
    task.run(async () => {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
        base64: true,
      });
      if (!result.canceled) {
        const asset = result.assets[0];
        if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024)
          throw new Error("Choose a photo smaller than 5 MB.");
        if (!asset.base64)
          throw new Error(
            "This photo couldn’t be prepared. Please choose another image.",
          );
        const mime = asset.mimeType ?? "image/jpeg";
        if (!["image/png", "image/jpeg", "image/webp"].includes(mime))
          throw new Error("Choose a JPEG, PNG or WebP photo.");
        setPendingProfilePhoto(`data:${mime};base64,${asset.base64}`);
        setPhotoUri(asset.uri);
        if (/^(file|content):\/\//.test(asset.uri))
          update({ avatarUri: asset.uri });
      }
    });
  return (
    <AuthLayout
      title="Make it yours."
      scene="profile"
      eyebrow="YOUR PROFILE"
      busy={task.loading}
      action={
        <>
          <PrimaryButton
            label="Continue"
            disabled={task.loading}
            onPress={() => router.push("/create-account")}
            testID="profile-continue"
          />
          <Pressable
            accessibilityRole="button"
            disabled={task.loading}
            onPress={() => router.push("/create-account")}
            style={styles.skip}
          >
            <Text style={styles.skipText}>Skip for now</Text>
          </Pressable>
        </>
      }
      description="Add a photo and choose what you enjoy. Both are optional."
      centered
      onBack={() => router.back()}
      progress={{ step: 2, total: 3 }}
      logoSize={118}
      testID="profile-setup-screen"
    >
      <Text style={styles.label}>
        Profile Photo <Text style={styles.optional}>(Optional)</Text>
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add profile photo"
        onPress={pick}
        disabled={task.loading}
        style={styles.photo}
      >
        {photoUri ? (
          <Image
            source={{ uri: photoUri }}
            contentFit="cover"
            style={{ width: "100%", height: "100%" }}
          />
        ) : (
          <>
            <AuthIcon name="camera" size={30} color={authColors.muted} />
            <Text style={styles.photoText}>Add Photo</Text>
          </>
        )}
      </Pressable>
      <Text style={styles.label}>
        Select your interests <Text style={styles.optional}>(Optional)</Text>
      </Text>
      <View style={styles.grid}>
        {interests.map(({ label, icon }) => {
          const selected = draft.interests?.includes(label) ?? false;
          return (
            <SelectionPressable
              selected={selected}
              selectedColor="#F6EDD7"
              restColor="#FFFFFF"
              key={label}
              accessibilityRole="checkbox"
              accessibilityLabel={label}
              accessibilityState={{ checked: selected }}
              aria-checked={selected}
              disabled={task.loading}
              onPress={() =>
                update({
                  interests: selected
                    ? draft.interests?.filter((item) => item !== label)
                    : [...(draft.interests ?? []), label],
                })
              }
              style={[styles.interest, selected && styles.selected]}
            >
              <AuthIcon
                name={icon}
                size={24}
                color={selected ? authColors.goldDark : authColors.navy}
              />
              <Text style={styles.interestText}>{label}</Text>
              <View style={{ width: 14 }}>
                {selected ? (
                  <AuthIcon
                    name="check"
                    size={14}
                    color={authColors.goldDark}
                  />
                ) : null}
              </View>
            </SelectionPressable>
          );
        })}
      </View>
      <AuthErrorMessage message={task.error} />
    </AuthLayout>
  );
}
const styles = StyleSheet.create({
  label: {
    color: authColors.navy,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 8,
  },
  optional: { color: authColors.muted },
  photo: {
    width: 112,
    height: 112,
    borderRadius: 36,
    backgroundColor: "#F0EADC",
    borderWidth: 1,
    borderColor: authColors.outline,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    gap: 8,
    marginBottom: 17,
    overflow: "hidden",
  },
  photoText: { color: authColors.muted, fontSize: 13 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 19 },
  interest: {
    flexBasis: "48%",
    flexGrow: 1,
    minHeight: 68,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: authColors.outline,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 8,
    backgroundColor: "#FFFFFF99",
  },
  interestText: { fontSize: 14, color: authColors.navy, flex: 1 },
  selected: { backgroundColor: "#F6EDD7", borderColor: authColors.gold },
  skip: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 5,
  },
  skipText: { color: authColors.navy, fontSize: 14, fontWeight: "600" },
});
