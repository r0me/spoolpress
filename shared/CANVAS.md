# CANVAS tag layout

Both apps use the same 36-byte profile. The website exports nine NFC Tools commands. Android writes with NFC-A, checks the response to each page and rereads the entire profile. Web NFC only handles the separate NDEF label format. Keep those labels on separate stickers.

| Decimal page | Content |
| --- | --- |
| 16–17 | Header and ELEGOO vendor key, 36 EE EE EE EE 00 00 00 |
| 18 | Four-byte material code |
| 19 | Two-byte subtype followed by zeros |
| 20 | RGB followed by FF |
| 21 | Minimum and maximum nozzle temperatures, two bytes each |
| 22 | Reserved, zeros |
| 23 | Diameter in hundredths of a millimeter and net weight in grams, two bytes each |
| 24 | Encoding month in YYMM binary-coded decimal, then C8 00 |

Integers use big-endian order. Standalone profile verification ignores page 24. Never write lock, configuration, or UID pages. Dynamic lock pages are 40, 130 and 226 for NTAG213, 215 and 216 respectively. Unknown tags fail closed. Restore is scoped to the same UID and phone. A power loss or lost tag can cause partial writes.

## Data and validation

The snapshot comes from [Open Filament Database](https://openfilamentdatabase.org/) under its bundled MIT notice. The web refresh is session-only. Keep both catalog files and notices aligned. Both encoders are release snapshots. Run the parity test after changes. The test substitutes temperatures where none are available, while the actual UI requires user input.

The [community layout](https://github.com/DnG-Crafts/ELG-RFID) and [material codes](https://github.com/Savion/elegoo-rfid-editor) are experimental. Printer firmware can interpret variants differently. Check the spool label, review the displayed CANVAS material and test a spare sticker first.
