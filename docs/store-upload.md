# Sending MathsRide to the stores

The **Store upload** workflow makes the builds. It runs only by hand and never releases anything.

This repository is public. Never put a key, password or certificate in it.

## Google

The workflow puts an unsigned file on the `store-build` branch. Sign it outside GitHub with the upload key, whose name inside the key file is `upload`:

`jarsigner -keystore upload.jks -sigalg SHA256withRSA -digestalg SHA-256 -signedjar mathsride.aab mathsride-unsigned.aab upload`

Then upload it in Play Console. The key file and its password are kept with the project's private files. With Play App Signing, Google can replace a lost upload key.

## Apple

The workflow signs the build and sends it to App Store Connect, where it waits. It runs from `main` only and needs these secrets in GitHub under Settings, Environments, **stores**. Allow that environment to run from `main` only.

| Secret | What it is |
| --- | --- |
| `APPLE_API_KEY` | The text of the `.p8` key from App Store Connect, Users and Access, Integrations |
| `APPLE_API_KEY_ID`, `APPLE_API_ISSUER_ID` | Shown beside that key |
| `APPLE_TEAM_ID` | On the Membership page of the Apple developer account |

## Version numbers

Before an upload, change the version people see in `android/app/build.gradle` (`versionName`) and `ios/App/App.xcodeproj/project.pbxproj` (`MARKETING_VERSION`). The build number goes up by itself.
