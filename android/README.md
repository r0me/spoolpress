# Spoolpress for Android · Test build 0.4.2

Offline Android 8+ app with native NFC-A and a bundled catalog interface. No server, account or external NFC writer is needed. The web edition is separate. The Android catalog is a snapshot with 174 Inland variants. It uses the Open Filament Database under the included MIT license.
https://openfilamentdatabase.org/ • https://github.com/Savion/elegoo-rfid-editor • https://github.com/DnG-Crafts/ELG-RFID

## First test

Enable NFC, unlock the phone, open Spoolpress and start with Read tag on one spare NTAG213, NTAG215 or NTAG216 sticker. Try this on a blank, expendable sticker first. Keep other tags away. The scanner only listens when you start an operation in the app. It reads the nine CANVAS pages even when there is no URL. It does not change the web edition's saved links.

Pick the correct color and line. Check the displayed CANVAS mapping, temperatures, 1.75 mm diameter and net weight. PLA Basic and Matte require label temperatures. Select Write tag, scan, lift the phone, review the existing pages and proposed data, confirm and tap the same sticker again. Hold still until verification completes. Use Verify tag to compare the selected profile later. It ignores the encoding month field. For the printer, hold the sticker against the CANVAS recognition area, check the detected material and color and select the correct slot. Keep your calibrated slicer profile. The format uses the ELEGOO brand field and a single RGB color. The encoding month is used as a placeholder for the production month.

Only pages 16–24 are written. Nothing changes the tag's URL, password, manufacturer, lock bits or configuration. Unknown data, nonstandard versions or protection flags can cause rejection. Avoid valuable tags. A transfer can fail halfway. Restore backup uses the most recent pre-write copy for that UID on this phone and overwrites only those nine pages after confirmation. Restore before another write if something goes wrong. Clearing app data or uninstalling deletes backups. No hardware testing has been performed.

## Development

Open this directory in Android Studio with Gradle 9.9.4, JDK 21, SDK platform 37.0 and Build Tools 36.0.0. Run gradle :app:assembleDebug with installed Gradle. The application ID is com.r0men.spoolpress for both debug and release builds. The original imported APK was built directly with ECJ 3.39, SDK platform 35, Android Build Tools 35.0.0 (AAPT2, D8, zipalign and apksigner) and a temporary test key. Studio uses studio.xml, equivalent to AndroidManifest.xml without the package attribute. The test signing key is excluded. Version 0.4.2 installs separately from 0.4. Backups stay with the original app. A build with a different signer cannot update that APK in place. Restore any needed backups before uninstalling.

Simulated transport tests from this directory with JDK and Node installed

    javac -d test-out app/src/main/java/com/r0men/spoolpress/Card.java tests/TagTest.java
    node tests/profiles.js | java -cp test-out com.r0men.spoolpress.TagTest

Simulated round trips substitute sample values for missing temperatures only in the tests. They do not establish real printer or phone compatibility.

## Version 0.4
Dark navy catalog and Android dialogs. GET_VERSION selects the chip and protection page (40, 130 or 226 decimal). The app declines locked, restricted, password-configured and unrecognized chips. A lock warning alone cannot determine what an NFC sticker was previously used for. Use blank stickers. The web app remains separate.

## 0.4.2
Read tag and Help stay in the bottom bar. Clear filters follows the color list. Android system bars, keyboard and cutouts are handled outside the WebView. This build updates 0.4.1 in place.
