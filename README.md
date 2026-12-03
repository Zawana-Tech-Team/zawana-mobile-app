# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

For the Android release APK, EAS environment/signing setup, Firebase Console steps and device verification checklist, see [Android release instructions](ANDROID_RELEASE.md).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.

Android launcher, splash, schemes, release builds and Firebase verification: [Android branding audit](docs/ANDROID_BRANDING.md).

For the Version 1 member/coach implementation, verification evidence and remaining release work, see [Version 1 implementation](docs/V1_IMPLEMENTATION.md).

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
