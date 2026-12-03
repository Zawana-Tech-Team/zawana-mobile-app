> **1 December 2026 V1 update:** SDK patches, native push integration and English/Myanmar interface work are recorded in [V1 implementation](docs/V1_IMPLEMENTATION.md) and [native push/local acceptance](docs/NATIVE_PUSH.md). The new `development-acceptance` APK targets only the local emulator API and is not a production distribution. Historical APK links and device findings below do not verify the new build.
>
> **6 November 2026 branding update:** Native ZAWANA identity is now configured for version 1.0.1. See [Android branding audit and current build results](docs/ANDROID_BRANDING.md). The version 1.0.0 artifact and findings below are historical and do not verify the new branded build.

# ZAWANA Mobile — Android release guide

Prepared 5 November 2026. **The signed release APK cloud build succeeded. Device functionality is NOT TESTED.**
EAS authentication and access to the existing project are verified. Existing remote signing credentials were reused. Firebase Console registration and device functionality remain unverified.

**[Download the signed APK](https://expo.dev/artifacts/eas/RzB7HI2NO0V5wNL0ngC-ICR2AqslKVpuFqWly6NeUBY.apk)** · [Successful build logs](https://expo.dev/accounts/zawana/projects/zawana-mobile-app/builds/60dc1d9d-69a1-43c8-896d-26bc1398ea87)

Build `60dc1d9d-69a1-43c8-896d-26bc1398ea87`, app `1.0.0`, Android version code `2`, preview release APK, 149,716,241 bytes (approximately 143 MiB). Firebase release fingerprints are **not registered yet**, as confirmed by the owner; standalone Google/phone sign-in remains pending that setup and device verification.

## Downloaded APK verification

The actual completed artifact was downloaded and inspected with Android SDK `apksigner`, `aapt`, `apkanalyzer`, and the existing certificate helper:

- APK signature verification **PASSED** using APK Signature Scheme v2; the certificate SHA-1/SHA-256 match the existing EAS signing key recorded below.
- Package `com.zawana.mobile`, version `1.0.0`, version code `2`, minimum SDK `24`, target SDK `36`.
- `android:debuggable=false`, `android:usesCleartextTraffic=false`; camera and internet permissions are present; microphone recording permission is absent.
- Bundled `assets/index.android.bundle` contains `https://thezawana.com/api` and does not contain `http://10.0.2.2:8000`.
- Native libraries are packaged for `arm64-v8a`, `armeabi-v7a`, `x86`, and `x86_64`.
- APK SHA-256 checksum: `bccb59041069dd1ec74d341b1892323ffd272a09459dc3edde136f51bbf2cbd9`.

These artifact checks do not establish installation or application functionality on a device. Do not confuse the APK file checksum with its signing-certificate fingerprint used in Firebase.

## Repository audit

- Expo `57.0.31`, React Native `0.86.3`, React `19.2.3`, Expo Router `57.0.29`.
- npm project with `package-lock.json`; use `npx`, and `npm ci` on a fresh checkout. Local validation used Node `26.11.1` and npm `11.20.0`. The cloud worker reports Node `22.23.1`, Java `17` and NDK `27.1.12297006`. Do not switch package managers or regenerate the lockfile unnecessarily.
- Routes are in `src/app/`; member/staff UI, API, authentication, attendance, bookings and notifications live outside the route tree.
- Android package and namespace: **`com.zawana.mobile`**. App version remains **`1.0.0`**. Existing icon, adaptive icons, splash, orientation, theme and deep-link scheme are retained. Launcher label remains `zawana-mobile-app`.
- EAS owner `zawana`, project ID `104df23b-6450-4217-be6c-7d1ecf98689f`.
- Native `android/` and `ios/` directories are tracked locally, but the existing `.easignore` excludes both from cloud uploads. EAS uses Prebuild and the config plugins. Make cloud native changes through `app.json` / `app.config.ts`, not those local directories. Do not remove these exclusions without reviewing the native configuration and signing implications.
- Checked-in Android release Gradle configuration references the debug keystore and allows cleartext traffic. It is **not** the cloud release configuration: EAS regenerates Android and injects the remote signing credentials. Do not distribute a locally assembled APK from that stale project as the EAS release.

### Dependency findings

`npx expo install --check` reports dependencies are up to date. `npm ls` reports a single installed copy of each native dependency below, with no peer conflicts:

| Dependency | Installed | Finding |
| --- | --- | --- |
| RNFirebase app / auth | 26.4.0 / 26.4.0 | Versions match; retain native app/auth plugins. Web Firebase 12.19.0 supports the separate web implementation. |
| Nitro Google Sign-In / Nitro Modules | 2.3.0 / 0.37.1 | Nitro Modules satisfies Sign-In's >=0.36.0 peer requirement. Native compilation still needs the cloud build. |
| Reanimated / Worklets | 4.5.1 / 0.10.1 | Matches SDK 57 and the packages' RN 0.86 compatibility tables. Retain Hermes/New Architecture. |
| SVG | 15.15.4 | SDK-compatible; shared with QR generation. |
| Masked View | 0.3.2 | Installed through Expo Router; matches SDK 57. No additional direct dependency needed. |

No dependency upgrades were necessary. A successful compatibility check does not prove C++/Gradle compilation or device behavior.

## Build profiles

| Profile | Environment | Output | Purpose |
| --- | --- | --- | --- |
| development | development | Development client | Local development; may use HTTP/LAN networking. |
| preview | preview | Signed release **APK** | Direct installation, bundled JS, no Metro server required. |
| production | production | Signed release **AAB** | Google Play distribution. Use preview when an installable APK is required. |

Preview and production explicitly set `EXPO_PUBLIC_API_URL=https://thezawana.com/api`, select their matching EAS environment, use remote credentials, and auto-increment Android version codes using the existing remote version source. This URL is public configuration, not a secret. Change the appropriate profile if staging is introduced later.

Release configuration rejects missing/insecure/local API URLs, accidental package ID overrides, and mismatched Firebase project/package/web OAuth client configuration. A preview/production profile takes precedence over a local development `APP_ENV`.

Camera and internet permissions are explicit. QR scanning requests camera access at runtime. Profile photo selection remains available. Microphone recording permission is blocked because the existing app has no audio-recording flow. The final merged manifest must still be checked in the built APK.

## EAS account, environment and signing setup

Run from the project root:

```sh
npx eas-cli@latest login
npx eas-cli@latest whoami
npx eas-cli@latest project:info
```

Use an account with access to the existing `zawana` project. Do not initialize a replacement EAS project.

During this preparation, project access was confirmed and the existing JKS keystore `Build Credentials yXSlDPbvNQ` was reused without replacement. The preview environment has no EAS variables; the submitted build uses the public HTTPS API set in its profile and the existing ignored-but-uploaded native Firebase file. Provisioning the file variable remains advisable for reproducible builds from fresh checkouts.

Configure each EAS environment in the Expo dashboard, or with `env:set`. The CLI installed during this audit is 27.4.1; `env:create` is deprecated in favor of `env:set`.

| Variable | Where / visibility | Requirement |
| --- | --- | --- |
| `APP_ENV` | Profile `env` | Already `preview` / `production`. |
| `EXPO_PUBLIC_API_URL` | Profile `env`, public | Already the approved live URL; profile value is authoritative. |
| `FIREBASE_ANDROID_CONFIG` | EAS **file** variable, sensitive | Upload the refreshed `google-services.json` for `com.zawana.mobile` in `zawana-54de8`. Alternatively, the existing local `firebase-config/google-services.json` is uploaded by `.easignore`; fresh clones must supply it. |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | EAS string, plaintext or sensitive | Optional on Android: native code uses `autoDetect` from the Firebase file if absent. If supplied, use the file's **type 3 Web client ID**, not its Android client ID. |
| `EXPO_PUBLIC_FIREBASE_*` | EAS strings, plaintext or sensitive | Required for web builds; Android uses the native file. If project ID is supplied, it must match the native Firebase project. |
| `ANDROID_PACKAGE` | Optional EAS string | Omit, or use exactly `com.zawana.mobile`; app config already defines it. |

Example file uploads after downloading the correct Firebase file:

```sh
npx eas-cli@latest env:set preview --name FIREBASE_ANDROID_CONFIG --type file --visibility sensitive --value ./firebase-config/google-services.json
npx eas-cli@latest env:set production --name FIREBASE_ANDROID_CONFIG --type file --visibility sensitive --value ./firebase-config/google-services.json
```

Sensitive file variables allow local EAS configuration resolution as well as cloud use. Secret-visibility values cannot be read during local configuration resolution. Firebase client configuration and OAuth client IDs are shipped in the app and are not server credentials.

The ignored local `.env` currently targets `http://10.0.2.2:8000` for emulator development. It is excluded from cloud uploads and is overridden by the release profile's HTTPS URL. Do not upload the whole `.env` blindly. Never put Admin service accounts, private keys, database passwords, OAuth client secrets, payment secrets or privileged backend tokens in `EXPO_PUBLIC_*`, app `extra`, assets or source code.

For an iOS build separately supply `FIREBASE_IOS_CONFIG` and the existing iOS Google URL scheme; Android setup does not provision Apple signing or APNs.

Configure/review the Android signing credentials:

```sh
npx eas-cli@latest credentials --platform android
```

Reuse the existing release keystore if this package has already been distributed. If no release key exists, let EAS generate and manage one. Keep a secure backup. Do not use `android/app/debug.keystore` for release distribution. Initialize/check the remote version code before building if a higher version has already been distributed; `build:version:get` and `build:version:set` are available in EAS CLI.

## Firebase Console manual checks

1. Open Firebase project **`zawana-54de8`** and select Android app **`com.zawana.mobile`**. Confirm Google sign-in and every provider used by your app are enabled. Confirm the backend verifies identity tokens against this same project.
2. Obtain **SHA-1 and SHA-256 of the actual EAS release signing certificate** from EAS credentials or a downloaded signed APK. Add both fingerprints to this Firebase Android app. The local JSON has a Web OAuth client, but no Android OAuth certificate entries; this does not establish what is currently registered in the Console.
3. Confirm the Android OAuth client uses the exact package and release SHA-1, and that the Web OAuth client used for ID tokens belongs to the same project. Download an updated `google-services.json`, replace the ignored local copy, and update the EAS file variable in both environments. Rebuild after changing embedded configuration.
4. For phone authentication, enable the Phone provider and review SMS billing/quota and allowed destination regions, including the countries used by ZAWANA. Test with Firebase fictional phone numbers first. Register SHA-256 for Play Integrity and SHA-1 for the reCAPTCHA fallback; sideloaded APKs can use the fallback. Check Firebase API-key restrictions and the `zawana-54de8.firebaseapp.com` reCAPTCHA flow. Do not disable app verification for release users.
5. For future Google Play distribution also register the **Play App Signing** certificate fingerprints; these can differ from the EAS upload/release keystore.

The existing EAS release certificate reported these public fingerprints on 5 November 2026. Register them under the Firebase Android app `com.zawana.mobile`; this does not require exporting its private key:

```text
SHA-1:   BC:08:D1:EE:A6:14:8D:20:92:39:12:2A:B1:D5:AD:D7:21:53:18:5D
SHA-256: 2C:28:7B:E0:F7:15:22:A2:95:F3:02:C6:A5:F9:E0:2B:11:D3:D2:2B:1C:34:D9:93:1D:1D:5C:97:A1:89:F4:24
```

The project owner confirmed on 5 November 2026 that these release fingerprints are **not registered yet**. Add both in Firebase Console → Project settings → Your apps → Android `com.zawana.mobile` → Add fingerprint. Verify the Google/Phone providers, then download the refreshed client configuration and compare client IDs against the file used for the build. If embedded client configuration changes, update the file and rebuild. Compare the completed APK's certificate with these values before distribution. Standalone Google/phone sign-in must remain unverified until registration and device tests are complete.

After downloading an APK, the existing helper can read its public certificate fingerprints without exporting private keys:

```sh
python3 scripts/qa/apk-signing-cert.py /path/to/zawana.apk
```

This helper reads certificates; use Android SDK `apksigner verify --print-certs /path/to/zawana.apk` when available to verify the signature as well. Android's installer also validates APK signatures.

## Backend verification and requirements

The approved API is **`https://thezawana.com/api`**. The existing API client accepts a base with `/api` and will not duplicate it. On 5 November 2026:

- TLS verification succeeded; `GET /api/health` returned JSON HTTP 200 identifying `zawana-api`.
- Unauthenticated `GET` requests to `/api/auth/me`, `/api/member/dashboard`, `/api/attendance?month=2026-11`, `/api/notifications?history=1`, `/api/court-booking/bookings`, `/api/private-courses` and `/api/staff/private-courses/bookings` returned JSON HTTP 401 `SESSION_REQUIRED`.
- These are reachability and authentication-boundary checks. They do not verify authorized payloads, bookings, payment processing or persistence. No backend changes or business mutations were made.

The backend owner must confirm the deployed mobile authentication/session endpoints and feature contracts match `src/auth/api.ts`, Firebase project verification is correct, supported user roles have their real permissions, asset URLs work over HTTPS, and the deployed payment-provider configuration is valid. Native networking does not require browser CORS configuration; any web build needs its own allowed origins. Do not weaken backend authorization to make mobile requests succeed.

Notifications currently use the existing REST inbox, refresh on foreground and poll once per minute while mounted. There is no push-token registration, Firebase Messaging or Expo Notifications dependency. Background/terminated push notifications require separately scoped app and backend work; this APK preparation preserves the existing inbox.

## Validate, build and install

```sh
npx expo install --check
npx expo-doctor
npx expo lint
npx tsc --noEmit
npm test
npx eas-cli@latest build --platform android --profile preview
```

The last command is the exact cloud APK build command. It requires Expo login, access to the existing project, Firebase configuration and valid signing credentials. A first build can prompt to create/select credentials. Do not add `--non-interactive` until credentials are provisioned.

Once EAS reports **Finished**, open the artifact link on the Android device, download the `.apk`, allow installation from that browser/file manager if requested, and install. Launch with Metro stopped and verify over cellular data. For a USB-connected device, optional Android platform tools can install it:

```sh
adb install -r /path/to/zawana.apk
```

An existing install with a different signing key cannot be updated in place. Use the original signing key to preserve app data; uninstalling a test install removes its local data. Preview and production retain the same package and cannot be installed side by side.

For every APK update, keep **both** `com.zawana.mobile` and the original signing key, and use a higher `versionCode` than the installed build. The preview profile auto-increments the remote code, but check the remote initial value against any previously distributed APK. Install the new APK over the existing one, or use `adb install -r`; do not uninstall or clear storage. These conditions preserve the Android app data directory. Session restoration still depends on valid backend sessions and Firebase credentials. Before distribution, verify upgrade installation with a signed test build containing known saved app state. Keep future app-storage migrations compatible with that state.

For a Play Store AAB later:

```sh
npx eas-cli@latest build --platform android --profile production
```

## Verification record and device checklist

Repository checks completed during preparation:

- [x] SDK compatibility check; npm native dependency tree inspected, no changes needed.
- [x] `eas.json` validated against the installed EAS CLI 27.4.1 schema.
- [x] Expo lint and TypeScript checks.
- [x] All **165 mobile tests passed** after edits, including five release-configuration regression tests and four additional QR slot contract tests.
- [x] Android Prebuild succeeded in a temporary copy with release environment settings; original native files were untouched. Generated manifest has cleartext disabled, camera/internet permissions and an audio-permission removal marker; package, icons, splash and Firebase copy were generated.
- [x] Android autolinking resolved Firebase app/auth, Masked View, Nitro Google Sign-In, Nitro Modules, Reanimated, SVG and Worklets.
- [x] Android release JavaScript/Hermes export succeeded (2,291 modules). Exported bundle contains `https://thezawana.com/api` and does not contain `http://10.0.2.2:8000`.
- [x] Public HTTPS health and unauthenticated feature route checks.
- [ ] Local backend QR integration suite: **FAILED during fixture setup**, before QR assertions. The resolved Prisma client expects a PostgreSQL datasource, while the selected SQLite suite supplies an isolated temporary `file:` URL. No production database was contacted and no backend source/client was regenerated. The initial failed run left an HTTP listener open; it was stopped and rerun with TAP reporting and `--test-force-exit` to expose the same datasource error (0 passed, 1 failed). A backend-owned test setup with the matching generated provider is needed before rerunning; this failure does not establish a QR business-logic defect.
- [x] **Cloud Expo Doctor: 21/21 checks passed.** Local results remain distinct: the earlier local run passed 20/21 with a CocoaPods tooling failure; the latest local run passed 19/21 with that failure plus an unexpected React Native Directory metadata-service response and a bundled-native-modules fetch warning. `expo install --check` and `npm ls` pass locally. Those local failures were not suppressed and did not reproduce on the cloud worker.
- [x] Existing Expo project and remote release keystore inspected; existing key reused. Preview EAS environment is empty; the submitted profile and uploaded public Firebase file provide Android configuration.
- [x] Cloud archive uploaded successfully and cloud Prebuild completed. No separate local `build:inspect` archive was required for this build.
- [ ] Firebase Console registration of the retrieved release certificate fingerprints: **owner confirmed not registered yet**.
- [x] Cloud Gradle/native compilation and signed APK artifact succeeded: build `60dc1d9d-69a1-43c8-896d-26bc1398ea87`, version code `2`.
- [x] Downloaded APK signature, existing certificate match, release manifest, architectures and bundled HTTPS API URL verified; APK file checksum recorded above.

Complete the following on the **actual signed release APK**, with authorized test accounts/data. Record build ID, APK checksum, signing SHA fingerprints, version code, Android/device model and results. Existing screenshots and emulator artifacts predate this APK and do not prove it works.

Device access check: `adb devices -l` returned **no attached devices**, including after cloud build completion. Every device check below is **NOT TESTED**. The signed APK download link is at the top of this guide.

- [ ] Install; cold launch offline and online; icon/splash/theme; no dev-server dependency; retry behavior; HTTPS over Wi-Fi and cellular.
- [ ] Email login, Google account chooser/sign-in/cancel/sign-out, phone verification if enabled, password recovery, registration/profile photo and session restoration after force-stop. Test denied permissions and interrupted networking.
- [ ] Member and staff route boundaries: member, coach, admin and badminton front desk. Unsupported roles and required-MFA accounts must retain the existing restricted/web-auth behavior. Verify sign-out blocks protected routes and clears prior account data.
- [ ] Attendance calendar/detail, QR scan camera permission granted/denied, real venue QR preview/confirm, expired/duplicate QR rejection and exactly one attendance deduction.
- [ ] Badminton availability, selection, booking/detail/history, conflicts, reschedule and cancellation; private-course booking and coach/staff actions. Use approved test records for mutations.
- [ ] Notifications inbox, unread count, mark-read persistence and foreground refresh. Do not expect background push delivery.
- [ ] Payment navigation, booking/purchase receipts and existing staff collection/reconciliation/refund permissions. Verify provider-backed actions with authorized test transactions; never infer payment success from navigation alone.
- [ ] Back navigation, deep links, SVG/QR rendering, animations, camera lifecycle on background/resume and supported Android versions/architectures; check native crash logs.

### QR requirements: source contract inspected, server/device tests pending

The mobile client validates the trusted check-in URL and the three category names, passes opaque tokens to the backend for preview/confirmation, and displays the backend-selected package and deduction. Existing mocked tests cover expired/duplicate rejection, safe failure on invalid balances and no automatic replay after ambiguous network failures. Those tests do **not** establish live server expiry or redemption rules.

Read-only inspection of the backend checkout referenced by `scripts/qa/workspace-backend.cjs` found an existing two-slot contract in `../zawana-web-app/backend/src/routes/qrCheckIn.ts`. The old mobile screen retained one code and omitted the slot argument, causing every issuance to target the default slot 1. The mobile API and front-desk screen now load both server slots via `GET /check-in/qr`, display them simultaneously, and send the selected slot and explicit replacement flag when issuing a code. Revocation still targets its server QR ID. Existing shared components, colors, QR format and navigation are retained; no backend implementation or production configuration was changed.

The inspected backend supports **two concurrent slots with different categories**, not three simultaneous categories or two slots containing the same category. It creates a two-hour expiration and rejects duplicate redemption **per member per QR**; different members may share the same displayed code. These existing business rules are preserved. A global one-use QR would be a different contract requiring separate backend work. Source inspection alone does not prove the deployed server matches this checkout.

Use authorized test users and packages to execute these integration checks. All are **NOT TESTED**:

| Requirement | Test and expected evidence |
| --- | --- |
| Foundation, Social and Pathway independence | Issue one code for each category; scan each with eligible test members; only the corresponding category's package is selected and deducted. |
| Multiple simultaneous active codes | Generate different categories in slots 1 and 2; prove both render and remain valid via server preview. Replace/revoke slot 1 and prove slot 2's token, expiration and validity are unchanged. Restore both after navigating away and returning. The backend rejects the same category in both slots. |
| Two-hour validity | Confirm server `expiresAt` is issuance time plus two hours; use backend-controlled test time or wait; verify acceptance before expiry and rejection after it. Changing device time must not extend validity. |
| One redemption | Redeem the same token twice as the same member; verify only one check-in and one deduction. A different eligible member may redeem that token once under the inspected backend contract. |
| Concurrent redemption | Submit the same token concurrently in an authorized test environment; verify atomic rejection of duplicates and correct final package balances. |
| Revocation and authorization | Revoked/expired tokens fail on the backend; members cannot issue/revoke staff QR codes; staff actions respect their role and category permissions. |

Do not mark this release functionally accepted until these live tests pass against the deployed backend and signed APK. Any additional backend changes require authorization; no production data was used for the local contract review.

## Common troubleshooting

| Symptom | Next action |
| --- | --- |
| EAS says `Not logged in` | Run `npx eas-cli@latest login` interactively, then `whoami` and `project:info`. Use an account with access to the existing project. Do not share passwords or Expo tokens in chat or source files. |
| Existing project inaccessible | Verify organization membership and access to project `104df23b-6450-4217-be6c-7d1ecf98689f`; do not reinitialize the project. |
| Missing Firebase file / package mismatch | Download the Android config for `com.zawana.mobile`, upload the file to the selected EAS environment, and verify file-variable resolution. Do not substitute an Admin service account JSON. |
| Google sign-in fails in release | Check actual APK signing SHA-1, package registration, enabled Google provider, type 3 Web OAuth client and Google Play services. Refresh the Firebase file and rebuild after embedded config changes. |
| Phone verification fails | Verify provider, SMS region/billing/quota, release SHA-1/SHA-256, API-key restrictions and reCAPTCHA return flow for sideloaded APKs. Keep app verification enabled for real users. |
| Network failure / 401 | Check `/api/health` from the device network and inspect sanitized errors. A 401 without a session is expected. For authenticated failures, check session expiry, refresh behavior and backend Firebase-project alignment. Do not log tokens. |
| APK installation rejected | Check free space, supported Android version/ABI, actual APK signature, same package/signing key and increasing version code. Do not uninstall a data-bearing install as the first fix. |
| Native build failure | Open the failing EAS build logs, identify the first actionable Gradle/CMake/codegen error and failing package, then make the smallest evidenced fix. Rerun relevant checks before retrying. Compatibility metadata alone does not prove compilation. |
| Expo Doctor CocoaPods failure | This local iOS tooling issue does not require switching the Android build to local compilation. Keep the failure visible; review cloud Android build logs independently. |
| No background notification | Existing functionality is a REST inbox. Push delivery is not implemented and needs separately scoped app/backend work. |

## Current blockers and next actions

1. **Expo project access:** authentication and owner access to the existing `zawana` project were verified. Future sessions can use `npx eas-cli@latest login` if needed.
2. **Signing/Firebase:** the existing signing key was reused and its public fingerprints are recorded above. The owner confirmed they are not registered in Firebase yet. Add both SHA-1/SHA-256 values and refresh/compare client configuration as described above. Never replace an existing production key without explicit approval.
3. **Cloud build: SUCCEEDED.** Build `60dc1d9d-69a1-43c8-896d-26bc1398ea87` used preview profile, app `1.0.0`, remote version code `2` and existing remote credentials. [Build logs](https://expo.dev/accounts/zawana/projects/zawana-mobile-app/builds/60dc1d9d-69a1-43c8-896d-26bc1398ea87). Download and install the artifact linked above; a successful build does not establish device functionality.
4. **Deployed QR contract:** verify the deployed backend matches the inspected two-slot, two-hour, per-member-redemption contract. The mobile single-slot defect is fixed and unit-tested; real-device and deployed integration verification remain pending.
5. **Device access:** connect an authorized physical Android device and test the signed artifact. Authentication, member/coach/front-office features, payments, notifications and upgrades are **NOT TESTED on device**.
6. **Backend integration test setup:** have the backend maintainer provide an isolated matching Prisma client/database setup. The SQLite suite currently fails because its resolved runtime client expects PostgreSQL. Do not regenerate a shared backend client or point tests at production to bypass this error.

## References

- [Expo SDK 57](https://docs.expo.dev/versions/v57.0.0/)
- [APK profiles and installation](https://docs.expo.dev/build-reference/apk/)
- [EAS profile reference](https://docs.expo.dev/eas/json/)
- [EAS environment variables](https://docs.expo.dev/eas/environment-variables/usage/)
- [Cloud Android build/signing process](https://docs.expo.dev/build-reference/android-builds/)
- [Managed signing credentials](https://docs.expo.dev/app-signing/managed-credentials/)
- [Upload exclusions](https://docs.expo.dev/build-reference/easignore/)
- [Firebase Google authentication](https://rnfirebase.io/auth/social-auth)
- [Firebase Android phone verification](https://firebase.google.com/docs/auth/android/phone-auth)
