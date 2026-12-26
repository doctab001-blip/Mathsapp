# Sending MathsRide to the stores

The **Store upload** workflow makes the signed builds. It runs only by hand, from `main`, and never releases anything. Google's file is uploaded in Play Console. Apple's build goes to App Store Connect and waits there.

This repository is public. Never put a key, password or certificate in it. They go in GitHub under Settings, Environments, **stores**. Allow that environment to run from `main` only.

| Secret | What it is |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | The upload key file, as base64. The key inside is named `upload` |
| `ANDROID_KEYSTORE_PASSWORD` | Its password, used for both the file and the key |
| `APPLE_API_KEY` | The text of the `.p8` key from App Store Connect, Users and Access, Integrations |
| `APPLE_API_KEY_ID`, `APPLE_API_ISSUER_ID` | Shown beside that key |
| `APPLE_TEAM_ID` | On the Membership page of the Apple developer account |

To make the upload key: `keytool -genkeypair -keystore upload.jks -alias upload -keyalg RSA -keysize 4096 -validity 10000`. Keep a safe copy outside GitHub. With Play App Signing, Google can replace a lost upload key.

Before an upload, change the version people see in `android/app/build.gradle` (`versionName`) and `ios/App/App.xcodeproj/project.pbxproj` (`MARKETING_VERSION`). The build number goes up by itself.
