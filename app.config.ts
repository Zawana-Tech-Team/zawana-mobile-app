import { existsSync, readFileSync } from "node:fs";
import type { ConfigContext, ExpoConfig } from "expo/config";

export default function configure({ config }: ConfigContext): ExpoConfig {
  const profile = process.env.EAS_BUILD_PROFILE;
  // A local .env must never turn a preview/production build into development.
  const development = profile
    ? profile.startsWith("development")
    : process.env.APP_ENV === "development";
  const release = profile
    ? !development
    : ["preview", "production"].includes(process.env.APP_ENV ?? "");
  const androidPackage = config.android?.package;
  if (process.env.ANDROID_PACKAGE && process.env.ANDROID_PACKAGE !== androidPackage)
    throw new Error("ANDROID_PACKAGE must match the existing Android application ID in app.json.");
  const androidFile =
    process.env.FIREBASE_ANDROID_CONFIG || config.android?.googleServicesFile;
  const iosFile =
    process.env.FIREBASE_IOS_CONFIG || config.ios?.googleServicesFile;
  const androidConfigured = Boolean(androidFile && existsSync(androidFile));
  const iosConfigured = Boolean(iosFile && existsSync(iosFile));
  const platform = process.env.EAS_BUILD_PLATFORM;
  if (
    platform === "android" &&
    (!androidConfigured ||
      !androidPackage)
  )
    throw new Error(
      "Supply FIREBASE_ANDROID_CONFIG and the registered ANDROID_PACKAGE before building.",
    );
  if (
    platform === "ios" &&
    (!iosConfigured ||
      !(process.env.IOS_BUNDLE_IDENTIFIER || config.ios?.bundleIdentifier))
  )
    throw new Error(
      "Supply FIREBASE_IOS_CONFIG and the registered IOS_BUNDLE_IDENTIFIER before building.",
    );
  if (androidConfigured) {
    const firebase = JSON.parse(readFileSync(androidFile!, "utf8"));
    const client = firebase.client?.find(
      (entry: { client_info?: { android_client_info?: { package_name?: string } } }) =>
        entry.client_info?.android_client_info?.package_name === androidPackage,
    );
    if (!client || !firebase.project_info?.project_id)
      throw new Error("Firebase Android configuration must contain the registered Android application ID.");
    if (process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID &&
        firebase.project_info.project_id !== process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID)
      throw new Error("Native and public Firebase configuration must use the same Firebase project.");
    const webClient = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
    if (webClient && !client.oauth_client?.some(
      (entry: { client_type?: number; client_id?: string }) =>
        entry.client_type === 3 && entry.client_id === webClient,
    ))
      throw new Error("Google web client ID must match the type 3 OAuth client in the Firebase Android configuration.");
  }
  const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (!development && (release || apiUrl)) {
    let url: URL;
    try { url = new URL(apiUrl ?? ""); }
    catch { throw new Error("Release builds require EXPO_PUBLIC_API_URL to be a reachable HTTPS ZAWANA API endpoint."); }
    // IP literals and local hostnames cannot serve as the deployed release API.
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash ||
        !url.hostname.includes(".") || /^\d+\.\d+\.\d+\.\d+$/.test(url.hostname) ||
        /(^|\.)(localhost|local|internal|test|invalid|example)$/.test(url.hostname))
      throw new Error("Release builds require a public HTTPS API URL without credentials, query parameters or fragments.");
  }
  const nativePlugins = new Set([
    "@react-native-firebase/app",
    "@react-native-firebase/auth",
    "react-native-nitro-google-signin",
    "expo-build-properties",
  ]);
  const plugins = (config.plugins ?? []).filter(
    (plugin) =>
      !nativePlugins.has(
        typeof plugin === "string" ? plugin : (plugin[0] ?? ""),
      ),
  );
  if (androidConfigured || iosConfigured)
    plugins.push("@react-native-firebase/app", "@react-native-firebase/auth");
  if (iosConfigured || process.env.GOOGLE_IOS_URL_SCHEME)
    plugins.push([
      "react-native-nitro-google-signin",
      {
        ...(process.env.GOOGLE_IOS_URL_SCHEME
          ? { iosUrlScheme: process.env.GOOGLE_IOS_URL_SCHEME }
          : {}),
      },
    ]);
  plugins.push("expo-apple-authentication", "expo-dev-client", [
    "expo-build-properties",
    {
      // RNFirebase 26 uses its default Swift Package Manager integration.
      ios: {},
      android: { usesCleartextTraffic: Boolean(development) },
    },
  ]);
  return {
    ...config,
    name: config.name ?? "ZAWANA",
    slug: config.slug ?? "zawana-mobile-app",
    plugins,
    extra: { ...config.extra, localAcceptance: profile === "development-acceptance" },
    ios: {
      ...config.ios,
      usesAppleSignIn: true,
      ...(process.env.IOS_BUNDLE_IDENTIFIER
        ? { bundleIdentifier: process.env.IOS_BUNDLE_IDENTIFIER }
        : {}),
      ...(iosConfigured ? { googleServicesFile: iosFile } : {}),
      infoPlist: {
        ...config.ios?.infoPlist,
        UIBackgroundModes: ["remote-notification"],
        ...(development
          ? {
              NSAppTransportSecurity: {
                NSAllowsLocalNetworking: true,
                NSAllowsArbitraryLoads: true,
              },
            }
          : {}),
      },
      entitlements: {
        ...config.ios?.entitlements,
        "aps-environment": development ? "development" : "production",
      },
    },
    android: {
      ...config.android,
      ...(androidConfigured ? { googleServicesFile: androidFile } : {}),
    },
  };
}
