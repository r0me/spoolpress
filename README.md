# Spoolpress

An offline Android CANVAS tag writer and a browser companion for Inland filament and the Elegoo Centauri Carbon 2.

| Component | Start here |
| --- | --- |
| Android 0.4.2 | Open `android/` in Android Studio. The package is `com.r0men.spoolpress`. |
| Web | Serve `web/dist/` over HTTPS for mobile Web NFC. The existing private Spoolpress site is hosted separately. |
| Shared specifications | [CANVAS memory layout and catalog](shared/CANVAS.md) |
| Validation | [Tests](tests/check.sh) and [workflow](.github/workflows/build.yml) |

The browser can generate CANVAS commands. Direct CANVAS page access requires the Android app. Browser labels use NDEF and should have their own stickers. The iOS browser supports preparation and export only.

## Development and Codex Cloud

Use Node 24.15+ (24.x) and JDK 21 for the test suite. Run the install command in the cloud environment setup stage, with network access to the npm registry. The tests run offline.

```sh
npm ci --prefix tests --ignore-scripts --no-audit --no-fund
bash tests/check.sh
```

For local layout checks use `python3 -m http.server 8080 --directory web/dist --bind 127.0.0.1`. Use Android SDK platform 37.0, Build Tools 36.0.0 and Gradle 9.9.4 for `gradle -p android :app:assembleDebug`. GitHub Actions runs the tests and builds a debug APK for pushes, pull requests and manual runs. Download it from the workflow artifacts. A fresh runner's signing key differs from the earlier test builds and may differ between runs. Preserve backups before switching signers. No signing material is stored here.

To check the migration in a Codex Cloud task, run the tests above and report the results without changing production or touching a physical tag. Deploy web changes separately after review. GitHub pushes do not change the live website.

## History and roadmap

The initial migration reconstructs four web snapshots and four Android releases from the available sources. The Git tags name the imported snapshots. See [CHANGELOG.md](CHANGELOG.md) and [ROADMAP.md](ROADMAP.md).
