# Zawana mobile Version 1 implementation

Updated 2 December 2026. This records the implementation and its verification limits; it is not release approval.

## Implemented in this change

- Member navigation: Home, Book, Activity, Membership, Profile. Coach navigation: Home, Calendar, Bookings, Customers, Profile. Existing admin/front-desk destinations remain available to their existing roles.
- Warm neutral surfaces, charcoal typography, gold primary actions/selected states, notification bells, and separate `+N` pending-action badges.
- Member Home prioritizes the next booking, requests requiring response, an eligible package, outstanding payment and Book Court / Private Course / Scan Check-in actions.
- Court rental starts with dates and optional preferred times, then floor/court selection and available sessions. All selected dates/courts must support the chosen sessions. The existing cart/submission recovery remains in use, and selections survive review/back navigation.
- Activity has Bookings, Requests, Refunds and Payments. Booking history includes court, private-course and available weekly-class records with category filters. Requests group affected bookings under one maintenance/event apology while preserving individual actions and original schedules.
- Owned server rescheduling sessions use the same calendar, floor, court and time controls as booking. Availability preserves duration and the assigned coach. Review compares original/replacement schedules and the server quote. Cheaper replacements require explicit acknowledgement; more expensive court replacements require explicit consent to the current simulated-payment workflow. Consent is bound to the quote revision. Private-course proposals remain subject to coach approval.
- Refund requests use the existing response endpoint. Refund progress and completed refund records are displayed separately; the client does not calculate or issue a refund itself.
- Active Membership excludes inactive, expired, not-yet-valid and exhausted enrollments. Package Store shows images when supplied, descriptions, categories, prices, validity and weekday availability. Check-in/history entry points remain available.
- Renewal uses the server's carryover calculation, validity dates and revision, including `5 remaining + 10 new = 15 sessions`. A concurrent balance change produces a fresh quote. Package activation now sends the required explicit simulated-payment confirmation and a persisted retry key.
- Court/private-course payments use the current explicit simulated confirmation endpoints. Private courses still require coach approval before payment. Payment history comes from the member-scoped transaction ledger with server pagination, receipt details and visible simulated-payment labels. Receipt notification destinations retain transaction identity.
- Coach Home shows next/today sessions and pending work. Calendar defaults to Day with Week/Month overviews and date navigation. Bookings has status, search, date filtering and pagination; replacement requests provide approval or keeping the original time with a required reason. Customers are derived from the coach's assigned booking feed and paginated.
- Both roles use the same persistent notification inbox design, unread tint/dot, server pagination, read mutations and safe destination mapping. Reading does not delete a notification or resolve a pending action.
- Account name/phone edits, photo replacement and password recovery use existing authenticated APIs. Email remains locked. Language and sound preferences are stored separately per account/device; interface text reuses the existing web English/Myanmar translation corpus with English fallback for unmatched text.
- One Expo Network subscription refreshes reads on reconnection. Existing foreground/focus refresh remains. Offline notices explain which actions need connectivity. The client never queues or automatically replays financial/check-in mutations.
- Known incoming native links are retained in memory through authentication and routed only for the matching server-assigned role. Ownership/permissions remain enforced by each destination's API. Unknown schemes, external hosts and staff-management destinations are rejected.
- Member/staff page containers avoid the keyboard. Existing QR parsing, server preview, exactly-once server redemption rules and secure session storage are preserved.

## Backend contracts

Existing business contracts were checked against the sibling web backend source. The follow-up also adds native push routes, services and migrations there; production records remain unchanged:

| Capability | Existing API |
| --- | --- |
| Affected requests / response | `/rescheduling/requests`, `/rescheduling/requests/:id/respond` |
| Owned replacement session | `/rescheduling/member/bookings/:id/session` |
| Replacement availability / quote / confirmation | `/rescheduling/requests/:id/availability`, `/quote`, `/confirm` |
| Private-course proposals / decisions | `/rescheduling/private`, `/rescheduling/private/proposals/:id/decision` |
| Member refunds | `/rescheduling/refunds/mine` |
| Renewal quote / confirmation | `/member/badminton-enrollments/:id/renewal`, `/renew` |
| Package activation | `/member/badminton-packages/:id/purchase` with `requestKey` and `confirmed: true` |
| Court / course payment confirmation | `/payments/confirm`, `/member/private-courses/:id/pay` |
| Member payment ledger / receipt | `/transactions`, `/payments/:id` |
| Notification pagination / read | `/notifications?page=N&limit=20`, `/notifications/:id/read` |

Source inspection does not prove the deployed backend matches those contracts. Financial amounts, ownership, approval policy, locking and receipt uniqueness remain server responsibilities.

## Verification

- `npx expo lint`: passed, no warnings.
- `npx tsc --noEmit`: passed.
- `npm test`: 192 passed. Added Version 1 tests cover quote validation, carryover eligibility, stale renewal rejection, persisted activation keys, replacement consent/revisions, decisions, simulated-payment contracts, receipt authorization, notification pagination and deep-link allowlists.
- `scripts/qa/v1-mobile.cjs`: browser smoke checks with controlled API responses, at 390px and 320px. Covers member and coach navigation, package eligibility/renewal, grouped requests, lower-price gating, required coach rejection reasons, notification/pending-count independence, calendar/customers, dates-first rental, retained selection on return from review, and reconnect read refresh. Screenshots/results are in `artifacts/v1-mobile/`.
- Production health is reachable, but the authorized mobile email sign-in attempt returned 503 `AUTH_CONFIGURATION`: **Password authentication is not configured.** The deployed backend needs `FIREBASE_WEB_API_KEY`. Direct Firebase authentication succeeds, but production web-session verification independently returns 503 `AUTH_UNAVAILABLE`. Protected production contracts remain unverified; no production financial mutation was performed. See [production authentication handoff](PRODUCTION_AUTH_HANDOFF.md).
- `npx expo install --check`: passed after aligning all SDK 57 patches. Expo is now 57.0.34.
- Local Expo Doctor: 20/21 passed; local CocoaPods tooling remains unavailable.
- Isolated backend verification: 105 integration tests passed, including native/browser push, notification persistence, real HTTP booking/payment concurrency, renewal, check-in/attendance and private-course replacement decisions. The harness avoids the previously mismatched shared Prisma client.
- PostgreSQL schema validation passed with the prepared native push models and migration.
- `scripts/qa/v1-live-local.cjs`: actual Firebase-backed login through localhost:8000, server-calculated renewal and source-package retirement, a single booking under rapid double-tap, atomic simulated payment with a single ledger record after retry, Myanmar rendering, offline/reconnection and language restoration after reauthentication passed. This uses an isolated QA database; the original development database is unchanged. Web credentials intentionally remain in memory. Evidence is in `artifacts/v1-live-local/`.

To run the browser smoke checks, start a dedicated local web server with a local fixture API origin (the test intercepts the API; no mock backend process is needed), then use an installed Playwright module and Chromium:

```sh
EXPO_PUBLIC_API_URL=http://127.0.0.1:8194/api npx expo start --web --port 8093
PLAYWRIGHT_MODULE=/absolute/path/to/playwright node scripts/qa/v1-mobile.cjs
```

`PLAYWRIGHT_EXECUTABLE` can select a Chromium executable. The script defaults to the local macOS Google Chrome executable.

## Follow-up implementation and remaining release work

Native push registration, permission onboarding, session-bound revocation, safe tapping, foreground handling and backend durable delivery/receipts are now implemented. English/Myanmar interface coverage and Burmese line spacing have been expanded. Member and coach browser checks at 320 pixels include language switching and preserved identity values. SDK patch alignment is complete.

See [Native push and local acceptance](NATIVE_PUSH.md) for the source changes, credentials/deployment requirements, isolated integration harness and emulator build profile.

Remaining external acceptance work:

1. Android FCM V1 credential is assigned and real delivery/receipts passed on the authorized Android test device with the isolated API. EAS has no iOS credentials; APNs requires an Apple Developer team/key. Deploy/migrate the prepared production backend and enable native push there. See [iOS setup](IOS_PUSH_SETUP.md).
2. Signed Android code 8 passed artifact inspection, installation, local native sign-in, token registration, real English/Myanmar push, owned notification taps, read persistence and large-text/offline checks. The system-font-change check exposed overlapping refresh use; a shared refresh operation and generated `fontScale` handling are prepared in code 9. Its EAS build is queued for upgrade/regression verification. See [device acceptance](DEVICE_ACCEPTANCE.md). Physical-device and iOS verification remain distinct.
3. Review unmatched/dynamic Myanmar server copy and screen-reader behavior with a fluent reviewer. The [review pack](MYANMAR_ACCESSIBILITY_REVIEW.md) includes 876 translations, native large-text screenshots and technical findings; it is not a linguistic sign-off.
4. Correct the missing production password-authentication setting with server administrator access, then verify protected deployed contracts. The confirmed failure and exact handoff are in [production authentication follow-up](PRODUCTION_AUTH_HANDOFF.md). No production financial mutation or backend deployment was performed.

No build has been submitted to an app store or promoted to production.

## Normal local backend restored

On 2 December the isolated acceptance server was stopped and the standard sibling backend was started on port 8000 using its configured `prisma/dev.db`. Authenticated reads returned the actual six private courses and fifteen packages, with no Acceptance fixture entries. The emulator continues using `10.0.2.2:8000`, which maps to the host localhost. QA launchers and mutating browser acceptance checks now reserve port 8000 for the normal backend and use a separate test port (18000 by default). Existing temporary QA sessions require reauthentication against the normal database. No purchase, renewal, booking or payment was made against normal development data during this check.
