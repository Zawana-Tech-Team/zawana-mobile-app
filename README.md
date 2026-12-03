# Zawana mobile

Expo SDK 57 / React Native 0.86 app for members, coaches, and front-office staff. Screens live in `src/app/` and shared functionality in `src/`.

Use Node 22.23.5 and `npm ci`. Copy `.env.example` to `.env` and configure the public Firebase SDK values. Native Firebase authentication requires a development build; Expo Go does not contain these native modules.

```sh
npx expo start --dev-client
npm run lint
npm run typecheck
npm test
```

Production builds use `https://thezawana.com/api`. `app.config.ts` rejects insecure or local release endpoints. Keep native Firebase SDK config files in the ignored `firebase-config/` directory; never include Firebase Admin credentials in the application.

```sh
npx eas-cli@latest build --platform android --profile production-apk
npx eas-cli@latest build --platform android --profile production
npx eas-cli@latest build --platform ios --profile production
```

The first profile creates a signed APK for direct distribution; the second creates the Play Store AAB. EAS manages build numbers and existing remote signing credentials. iOS requires valid Apple distribution credentials. See [Android release instructions](ANDROID_RELEASE.md), [branding audit](docs/ANDROID_BRANDING.md), and [Version 1 implementation](docs/V1_IMPLEMENTATION.md) for configuration and workflow details.

## Local backend data

Run the normal API from the sibling backend repository:

```sh
cd ../zawana-web-app/backend
npm run dev
```

It uses that backend's configured local database and listens on port 8000. Use these development values so web and Android reach that same backend:

```dotenv
EXPO_PUBLIC_API_URL=http://localhost:8000
EXPO_PUBLIC_ANDROID_API_URL=http://10.0.2.2:8000
```

`10.0.2.2` is the Android emulator's route to the host computer. It reaches the same backend and database as the browser's `localhost:8000`; it is not a separate API server. The Android override also applies to relative image URLs and should be unset for preview/production builds. Physical devices need a reachable LAN or HTTPS backend URL.

```sh
npx expo start --dev-client --localhost --port 8081
```

Open `http://localhost:8081/sign-in` for the browser preview. The separate Zawana website uses `VITE_API_URL=http://localhost:8000/api`, so both apps read the same database when signed in to the same account. Native notification permissions and photo pickers follow Android or iOS behavior.

Courses load from `/api/private-courses`; membership packages and the member's enrollments load from `/api/member/dashboard`.

Do not use `scripts/qa/local-acceptance-backend.cjs` for normal app browsing. It creates a temporary fixture database on port 18000 and refuses port 8000. The mutating acceptance script also rejects port 8000, protecting the normal development data.
