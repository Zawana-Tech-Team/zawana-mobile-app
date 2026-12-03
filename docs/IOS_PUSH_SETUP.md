# iOS push setup

Status checked 1 December 2026. EAS reports **no iOS credentials set up** for `com.zawana.mobile`. The local Firebase iOS configuration belongs to `zawana-54de8` and uses the matching bundle identifier. No APNs `.p8` file was found in Downloads. No Apple login, key creation or iOS build has been performed.

## Information needed from the owner

An active Apple Developer Program team and access to its signing/push credentials are required. The owner can either sign in locally through EAS when prompted, including Apple's verification, or provide an existing APNs key's local file path plus its Key ID and Team ID. Passwords and private-key contents must not be pasted into chat or source files.

If creating the key manually, open [Apple Developer Keys](https://developer.apple.com/account/resources/authkeys/list), create a key with Apple Push Notifications service enabled for the appropriate team/app, record the Key ID and download the `.p8` file. Keep it outside the repository. Do not revoke an existing team key merely to create a new one; other apps may depend on it. See [Apple's key instructions](https://developer.apple.com/help/account/keys/create-a-private-key/).

## Configuration and verification

From this npm project:

```sh
npx eas-cli@latest credentials --platform ios
```

Select the appropriate build profile and **Push Notifications: Manage your Apple Push Notifications Key**. Use the existing team's key or let EAS provision one with authorized Apple access. Confirm the resulting key/team assignment to `com.zawana.mobile`. Signing certificates/provisioning are separate from the push key and are also absent in EAS.

Use EAS to build iOS after the team's bundle identifier, push capability and provisioning are ready. Verify the generated `aps-environment` entitlement against the signing profile. App config already declares remote-notification support; that declaration does not prove Apple provisioning or delivery.

A signed device build must then verify permission, token registration, foreground/background/terminated delivery, sound settings, receipt results, authorized tapping and sign-out suppression. There is no usable local iOS Simulator toolchain on this machine (`xcrun simctl` is unavailable), so an EAS device build and an authorized iPhone are the practical acceptance path.

References: [Expo push setup](https://docs.expo.dev/push-notifications/push-notifications-setup/), [Expo app credentials](https://docs.expo.dev/app-signing/app-credentials/).
