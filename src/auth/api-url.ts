/** Android emulators can use the host alias while web uses localhost for the same API. */
export function configuredApiUrl(
  platform: string,
  sharedUrl = process.env.EXPO_PUBLIC_API_URL ?? '',
  androidUrl = process.env.EXPO_PUBLIC_ANDROID_API_URL ?? '',
) {
  const shared = sharedUrl.trim();
  const local = /^http:\/\/(?:localhost|127\.0\.0\.1|10\.0\.2\.2|\[::1\])(?::[0-9]+)?(?:\/|$)/i.test(shared);
  return platform === 'android' && local && androidUrl.trim() ? androidUrl.trim() : shared;
}
