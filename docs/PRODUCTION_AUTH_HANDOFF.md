# Production authentication follow-up

Checked 1 December 2026 using the explicitly authorized test account. This is a release blocker; the API health check alone is insufficient.

## Confirmed deployed behavior

- `GET https://thezawana.com/api/health`: 200, service reachable.
- `POST /api/auth/mobile/email-login`: 503 `AUTH_CONFIGURATION`, message **Password authentication is not configured.**
- Reference ID: `b9335654-d5d8-4fda-95be-46321488e255`.
- In the inspected backend, this exact branch occurs when `FIREBASE_WEB_API_KEY` is missing (`backend/src/services/firebasePassword.ts`). The deployed message identifies the same configuration failure. No evidence justifies changing the supplied password or bypassing Firebase.
- Independent direct Firebase password authentication returned 200 for the same authorized account. Its genuine ID token was submitted through the existing production `/auth/session` web flow; that returned 503 `AUTH_UNAVAILABLE`, reference `f7141dbd-80c2-4060-9753-e199f67eefc2`. This is a second, independently observed failure. It does not establish whether the running API has an outbound-network, credential, identity-lookup or deadline issue; correlate server diagnostics/logs before changing those settings.
- No production booking, payment, refund, profile change or package mutation was performed. Protected production contract verification remains blocked by sign-in.

## Change for the server administrator

The repository's deployment workflow targets the Zeus server at `/var/www/zawana-app` and PM2 process `zawana-backend`. This workspace has no configured server SSH connection; its known SSH hosts cover GitHub only. GitHub CD secrets cannot be read from this workspace.

In the API's actual runtime environment, set `FIREBASE_WEB_API_KEY` to the web API key from the existing Firebase project **zawana-54de8**. The Firebase project settings show the web app configuration. This setting is different from the private FCM service-account JSON uploaded to Expo. Do not replace Firebase Admin credentials with the push-only account.

Preserve the deployment's other environment values and restart the existing PM2 process using the normal reviewed configuration. A stale PM2 environment may override `.env`; changing a file alone is not sufficient if PM2 already supplies that variable. Do not print the entire environment or copy private server credentials into the mobile app.

From the running backend environment, run the existing `auth:diagnostics` command and correlate both request IDs with the sanitized Firebase verification logs. Fix the cause of the web-session `AUTH_UNAVAILABLE` failure as well as the missing password setting, then repeat one authorized mobile sign-in. Verify session refresh/revocation and member-scoped read endpoints. Only after those pass can the deployed notification, rescheduling, refunds, package and payment contracts be checked with that authenticated account. Keep financial validation in the isolated acceptance database until production test transactions are explicitly scoped.

Native push also needs the prepared PostgreSQL migration, generated client and deployed worker configuration. FCM assignment in Expo does not deploy this backend code. Follow [native push deployment prerequisites](NATIVE_PUSH.md).

Evidence: `artifacts/v1-native/production-readiness.json` , `production-auth-failure.json` and `production-web-auth-readiness.json`. No tokens or passwords are stored in these files.
