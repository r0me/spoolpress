# Spoolpress

- Read README.md and shared/CANVAS.md before changing encoders or NFC operations.
- Run bash tests/check.sh after npm ci --prefix tests --ignore-scripts. Keep both encoders and catalog snapshots in sync.
- Preserve the Android application ID, backup compatibility, bottom controls, dark theme, tag identity check, write confirmation and read-back verification.
- Browser labels use NDEF only. Keep raw CANVAS memory operations in Android. Preserve explicit confirmation before overwriting or permanently locking a sticker.
- Keep signing keys and credentials out of the repository. Report simulations separately from physical testing.
