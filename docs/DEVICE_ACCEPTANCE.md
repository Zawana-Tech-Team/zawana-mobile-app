# Android V1 device acceptance

1 December 2026. Emulator: Android 37 Google Play image, `emulator-5554`. API: real Firebase-backed localhost:8000 with an isolated SQLite acceptance database; original development data is unchanged.

## Inspected artifact

- EAS build `bb2feb18-27ee-4f76-9d79-ad2b2369b917`, 1.0.1/code 8, `com.zawana.mobile`.
- APK SHA-256: `85f001e2c937fa06993a0165f667c9fa2c8bcf515394ad7a5639217f93705980`.
- Signing SHA-256: `2c287be0f71522a295f302c6a5f9e02b11d3d22b1c34d9931d1d5c97a189f424`, matches the existing release key. `apksigner verify` passed; `adb install -r` succeeded.
- Both Expo Notifications and Expo Network are present in the compiled DEX. Notification permission is declared and was granted through the actual Android prompt.
- QA-only local API `http://10.0.2.2:8000/api` is bundled. Cleartext is enabled for this acceptance build. This is not a production distribution.

## Device results for code 8

| Check | Result |
| --- | --- |
| Native Firebase-backed member sign-in | Passed |
| Explanation before Android notification permission | Passed |
| Real Expo/FCM device registration | Passed; active device row confirmed |
| Generic English push, silent preference | Passed; Android notification shade and provider receipt `ok` |
| Myanmar push from saved language preference | Passed; generic Myanmar body and provider receipt `ok` |
| Notification tap opens the owned booking | Passed for foreground/background/closed-app scenarios |
| Tap persists read state without deleting the notice | Passed; recipient read row confirmed |
| Session/language restoration after process restart | Passed |
| Explicit sign-out | Passed; device disabled and application session revoked |
| Myanmar layout at system font scales 1.5 and 2.0 | Readable with wrapping and scrolling; five navigation items remain available |
| Offline notice and connectivity restoration | Passed; airplane mode restored to disabled afterward |
| Camera / QR | Android permission granted; emulator preview black. A real staff QR scan/redemption is not verified natively |
| TalkBack | Service bound and native controls inspected; complete speech/reading-order usability review remains pending |
| Runtime font-size change while signed in | Failed on code 8: activity recreation caused overlapping refresh use and session revocation |
| Physical Android / iOS | Not tested |

Evidence is in `artifacts/v1-native/`, including artifact metadata, Android screenshots, generic delivery receipt results and production authentication failure details. No push token, refresh token, private key or password is stored in the evidence reports.

## Follow-up code 9

[EAS build e9d63421-65f8-466a-b536-dae3b7d80d30](https://expo.dev/accounts/zawana/projects/zawana-mobile-app/builds/e9d63421-65f8-466a-b536-dae3b7d80d30) is queued. It preserves the package/signing key and adds:

- Shared bootstrap/API refresh operation, including persistence in the single-flight boundary.
- Generated Android `fontScale` configuration handling; generated manifest inspection passed.
- Localized accessibility descriptions for notification unread counts, pending actions, back/home, segments, sheets, rows and package balance.
- A larger notification sound switch touch area and additional Myanmar copy.

192 tests, TypeScript, lint and controlled member/coach browser regression checks pass. Those checks do not prove the new native artifact works. After the build finishes: inspect its signature/manifest, upgrade over code 8 without clearing storage, verify session/preferences, change system text size while signed in, check localized accessibility labels, and repeat push/sign-out checks. Record the new APK checksum and results here.

Production release remains blocked by the missing backend password-auth setting and undeployed native-push migration/service. APNs requires Apple team access. See [production handoff](PRODUCTION_AUTH_HANDOFF.md), [iOS push setup](IOS_PUSH_SETUP.md), and [Myanmar/accessibility review](MYANMAR_ACCESSIBILITY_REVIEW.md).
