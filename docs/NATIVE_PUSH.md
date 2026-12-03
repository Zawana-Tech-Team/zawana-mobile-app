# Native notifications and local acceptance

Updated 2 December 2026.

**Local backend correction:** port 8000 now runs the normal `zawana-web-app/backend` development server against its configured `prisma/dev.db`. Android reaches it through `http://10.0.2.2:8000/api`. The isolated acceptance server was stopped. New isolated runs default to port 18000 and explicitly refuse port 8000; the mutating browser acceptance script enforces the same separation. Earlier acceptance results below used the temporary QA database and are historical test evidence, not the normal member catalogue.

## Implemented

The mobile app uses SDK 57 `expo-notifications` and the existing Expo project. Both member and coach accounts receive the same permission explanation before the operating-system prompt. Registration is opt-in, per installation and authenticated backend session. Foreground alerts respect the current account and sound preference; notification taps fetch the actual owned notification before opening a known destination. Account changes/sign-out suppress local presentation and revoke the installation registration, with a saved revocation for reconnection.

Android has separate audible and silent channels. Device settings remain authoritative. Notifications do not alter notification-history read state until a user opens them, and pending-action badges remain separate. Cold-start taps are held until authentication/preferences have restored.

The sibling `zawana-web-app/backend` now includes:

- `src/routes/nativePush.ts`: configuration, authenticated registration, capability-based revocation and ownership-scoped notification resolution.
- `src/services/nativePush.ts`: persistent recipient delivery records, atomic claims, session/ownership/lifecycle checks, Expo sending, receipt reconciliation, invalid-token retirement and ambiguous-send protection.
- Matching SQLite and PostgreSQL schema changes and migration `20261201120000_native_push_notifications`.
- Integration tests for authorization, stale sessions, concurrent delivery, sound, receipts and account/token rotation.

Installation secrets and device proof stay in platform-secure storage. The server stores the secret hash. Revocation works after local credentials have been removed; it requires the installation secret and current binding. A stale account's revocation cannot disable a newer registration. Lock-screen content is deliberately generic, with English/Myanmar text selected from the saved preference. Private booking/payment details are retrieved only through the authenticated API. Expo collapse/tag keys and app deduplication suppress duplicate presentation; an ambiguous send is recorded as `UNCERTAIN` rather than resent automatically.

## Deployment prerequisites

1. Deploy the backend changes through its existing reviewed CI/CD workflow. Generate the PostgreSQL Prisma client and apply the new PostgreSQL migration with the normal backed-up release process. The local SQLite tests do not migrate production.
2. **Android FCM V1 credential configured on 1 December 2026.** The dedicated `zawana-push@zawana-54de8.iam.gserviceaccount.com` service-account key was uploaded to EAS and assigned to `com.zawana.mobile`. A subsequent EAS credential read confirmed the saved Firebase project and service account. The private JSON remains outside the repository; no private key is included in source or these notes. Credential assignment alone does not verify IAM permissions or delivery. Configure APNs credentials separately for iOS.
3. Provision these backend variables securely:

   ```dotenv
   NATIVE_PUSH_ENABLED=true
   EXPO_PUSH_PROJECT_ID=104df23b-6450-4217-be6c-7d1ecf98689f
   EXPO_PUSH_ACCESS_TOKEN=
   ```

   The access token is required if enhanced Expo push security is enabled. It belongs only on the backend, never in `EXPO_PUBLIC_*`, app config, client assets or source control. Leave `NATIVE_PUSH_ENABLED` unset/false until the database and delivery credentials are ready.
4. Install a new native build. An old APK/development client cannot load the added native modules.
5. On an authorized device, enable alerts from onboarding/settings. Verify registration, foreground delivery, background/terminated delivery, silent/audible preferences, OS-denied permission, token rotation, duplicate suppression, correct-account tapping and sign-out. Check provider receipts; an accepted ticket alone is not delivery proof.

Real English/Myanmar FCM test notifications were delivered only to the authorized test member on the Android emulator using the isolated QA database. Expo returned `ok` receipts, and taps opened the owned booking and persisted read state. Production backend deployment/configuration and iOS delivery remain pending. See [device acceptance](DEVICE_ACCEPTANCE.md).

## Checks

```sh
npx expo install --check
npx expo lint
npx tsc --noEmit
npm test
node scripts/qa/native-push-backend.cjs
```

The backend harness generates an isolated SQLite Prisma client and temporary database. It typechecks the actual backend against that client and runs native/browser push, notification history, court booking, private-course finance, renewal, attendance and rescheduling integration suites. It does not replace the backend's shared generated client or contact production databases. PostgreSQL schema validation is also performed separately.

`expo-doctor` currently passes 20 of 21 local checks. The remaining failure is local CocoaPods tooling. Android cloud compilation does not use that local iOS toolchain. iOS compilation and device acceptance remain separate work.

## Local acceptance environment

`scripts/qa/local-acceptance-backend.cjs` starts an isolated API on `localhost:18000` (or another explicit non-8000 `MOBILE_QA_PORT`) using a newly migrated temporary SQLite database. It copies the explicitly authorized test account's canonical Firebase mapping from the existing local database, then adds test-only catalogue/package/booking fixtures. The original database is read-only and unchanged. The normal Firebase-backed mobile email endpoint is used; authentication is not bypassed.

The `development-acceptance` EAS profile creates a signed standalone APK with the existing package/signing key and `http://10.0.2.2:8000/api` for the Android emulator. It is a QA artifact, not a production APK. Only that exact generated profile enables local transport; the client permits the exception only for loopback/emulator hosts on port 8000. Preview/production remain HTTPS-only. Tests enforce this separation.

A browser can test the actual API with `scripts/qa/v1-live-local.cjs`; provide the authorized email/password through environment variables, not source files. That script performs real Firebase-backed login and mutates only the isolated local QA database. It records renewal, reservation/payment deduplication and Myanmar rendering evidence in `artifacts/v1-live-local/`.

The live browser checks also passed offline/reconnection and saved language restoration after reauthentication. Browser credentials intentionally remain in memory; native secure-session restoration still requires the APK check. Repeated acceptance runs consume the backend's normal authentication allowance (five attempts per 15-minute bucket). Respect that limit rather than resetting counters or bypassing authentication.

Signed Android acceptance build: [bb2feb18-27ee-4f76-9d79-ad2b2369b917](https://expo.dev/accounts/zawana/projects/zawana-mobile-app/builds/bb2feb18-27ee-4f76-9d79-ad2b2369b917), app 1.0.1, version code 8. Submitted with the existing remote signing credential. EAS reports `FINISHED`; the build completed on 1 December 2026 at 19:46 Myanmar time. [Download the local-API QA APK](https://expo.dev/artifacts/eas/-4pH-pLWLc8wuZXEwiAJaceiAeXdG65XRtrSStoiK8M.apk). Signature inspection, installation, native sign-in, permission onboarding, registration, delivery receipts, owned taps and restart restoration have now been exercised for this artifact. A system-font-change session issue was found and is addressed in the queued code 9 build, which still needs device regression verification. It targets the emulator API on port 8000, not production.

The existing `scripts/qa/v1-mobile.cjs` remains a separate controlled-response browser smoke test. Its evidence includes member/coach navigation, booking and replacement consent, calendars/customers, reconnect refresh and Myanmar/English switching at 320 pixels. Those fixtures do not prove delivery through FCM/APNs.

The EAS archive excludes `.git` explicitly. Archive inspection found the old `.git/` pattern retained the shallow Git pack in this CLI version; the corrected `.git` pattern reduced uploads from 153 MB to 8 MB.

The follow-up code 9 build is [e9d63421-65f8-466a-b536-dae3b7d80d30](https://expo.dev/accounts/zawana/projects/zawana-mobile-app/builds/e9d63421-65f8-466a-b536-dae3b7d80d30). It retains the existing package/signing key and local-API acceptance profile. It contains the refresh/configuration-change and accessibility-label fixes.
