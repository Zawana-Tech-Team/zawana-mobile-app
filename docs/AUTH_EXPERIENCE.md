# Authentication experience

Updated 2 December 2026.

The welcome, phone/email sign-in, sign-up, OTP, account details, profile setup, password and recovery screens share warm paper backgrounds, restrained gold actions, clear labels and court-inspired graphics. Short entrance, focus, selection and press animations respect reduced motion. Primary form actions remain above the keyboard and safe area, with scrollable content for smaller screens and larger text.

Existing authentication services and route guards remain authoritative. Channel switches preserve phone/email selection; OTP controls respect expiry and resend cooldowns. The unsupported voice-call action was removed. Password visibility, validation, recovery, remember-session and duplicate-submit protection remain functional.

Optional registration photos are staged in memory and bound to the newly created account before upload. A failed upload leaves account creation successful and exposes a retry in Profile. Sign-out or signing in to an existing account clears staged data.

## Verification

- 195 automated tests pass; TypeScript, Expo lint and `git diff --check` pass.
- Browser checks exercise real email sign-in against `localhost:8000`, password visibility, remember-session payload, duplicate submission, channel switching, form validation, optional image selection, interest selection and password rules.
- All auth form screens were checked at 390 pixels and 320 × 568; the password action was also checked at a keyboard-sized viewport. Browser viewport checks do not replace native keyboard testing.
- The configured Firebase test phone/code was accepted by the native Android SDK on installed code 8 and opened account details. No member account was created. This verifies the existing native OTP path, not the redesigned artifact.
- Screenshots and browser results: `artifacts/auth-premium/`. No test OTP or password is stored in those reports.

## Review and native build

Web preview: `http://localhost:8094`, using the normal development backend at `localhost:8000`. Android uses its host alias `10.0.2.2:8000`.

[Android code 10 build](https://expo.dev/accounts/zawana/projects/zawana-mobile-app/builds/bf7ebff3-4c5c-4919-9f96-801007256968) finished and was installed over code 8 with `adb install -r` on `emulator-5554`. Its signature matches the existing app. The native welcome, phone, sign-up and password screens were inspected. The main action stays above the regular Android phone keyboard. Real localhost email sign-in reached the member dashboard, and explicit sign-out completed.

The fresh test-phone request remained pending in native Firebase verification before code entry. OTP is therefore not marked passed on code 10; the successful code 8 result above is separate. No test-phone member record was created. Android screenshots and artifact checksums are recorded in `artifacts/auth-premium/android/`.

System animation scales were restored to 1.0 after reduced-motion checks. The regular software keyboard is enabled in the emulator for review. Production configuration is deferred at the user's request.
