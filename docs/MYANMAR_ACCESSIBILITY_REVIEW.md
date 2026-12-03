# Myanmar and accessibility review

Updated 1 December 2026. Technical checks are distinct from a fluent linguistic or assistive-technology usability sign-off.

## Prepared for review

- `artifacts/v1-native/myanmar-copy-review.csv`: 876 interface translations with a pending-review column. Regenerate with `node --experimental-strip-types scripts/qa/export-myanmar-review.mjs`.
- `artifacts/v1-native/myanmar-home-large-text.png`: actual Android rendering at system font scale 1.5.
- `artifacts/v1-native/password-large-text-keyboard.png`: actual native password entry with the keyboard open; the password remains masked. The keyboard's submit action is available. This is not evidence that every form's primary button remains visible.
- `artifacts/v1-native/push-myanmar-background.png`: generic Myanmar notification in Android's notification shade.
- `artifacts/v1-mobile/member-myanmar-320.png` and `coach-myanmar-320.png`: member/coach browser layouts at 320 pixels.

## Technical findings and changes

The Android 1.0.1/code 8 build installed with the existing signing key. Notification permission onboarding, real Expo/FCM token registration, generic delivery, an `ok` provider receipt, owned booking navigation and notification read persistence passed against the isolated local API. English/Myanmar preferences persisted across sign-in and were reflected in the registered device language.

Large text wraps the member home and bottom navigation without removing the destinations. The Android TalkBack service bound successfully and could inspect the native controls. This does not certify Burmese speech pronunciation or the entire reading order.

The device check exposed a configuration-change/session problem: changing system font size recreated the main activity and overlapping refresh use revoked the test session. The source now declares `fontScale` handling through the Expo config plugin, and bootstrap/API refresh share one rotation. Generated manifest inspection includes `fontScale`; concurrent refresh and failure/retry tests pass. Code 9 is the new signed acceptance build for device verification of these changes.

The follow-up source also localizes notification unread labels, pending-action labels, back/home controls, segment labels, sheet controls, compact rows and session balance descriptions. The notification sound switch has a 44-point minimum touch height. `Payment records` is translated. These fixes are in code 9, not the original code 8 screenshots.

## Fluent reviewer work remaining

Review the CSV alongside the screens, especially:

1. Lower-price replacement acknowledgement: the difference is **not refunded**; preserve the amount and explicit consent.
2. Renewal arithmetic: remaining plus purchased sessions, validity restart and changed-quote wording.
3. Simulated payment disclosures: no real charge, and the confirmation action still records the server's simulated ledger transaction.
4. Coach approval/decline and keeping the original schedule: ensure they express distinct decisions.
5. Check-in success/duplicate/invalid/offline states and resulting balance.
6. Pending-action versus unread-notification terminology, Myanmar line wrapping, TalkBack pronunciation and navigation order.

Member names, identifiers, catalogue titles and unmatched server-originated text remain verbatim; dates/currency use business semantics. Some legacy server descriptions remain English. Record exact copy changes rather than translating names or inferring statuses. VoiceOver and a physical iPhone have not been tested. No fluent reviewer sign-off has been recorded.
