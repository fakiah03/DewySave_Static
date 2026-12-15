# DewySave

Open index.html in a modern browser or serve this directory as a static site. Chart.js, Lucide, Nunito from Google Fonts and the fifteen transparent WebP stickers are bundled. No build, account, database or API keys are needed. For GitHub Pages, copy the contents of this folder to the root of the selected publishing branch, with index.html at the top level. Keep the supplied mascot artwork with the site.

## First visit

Choose Get started in Dewy’s bubble for guided setup, or Skip to explore. Defaults are Fakiah, RM and a monthly target of RM 1,000. Setup gives the first goal a 90-day deadline, editable in My Savings. Settings includes a separate example ledger. Reloading the app returns to the personal ledger.

## Records and privacy

- Personal and demo records live in separate localStorage keys on the current browser origin. The same site opened from another address, device, browser or file path may have different records. Changes do not sync. Clearing storage or closing a private session can erase data.
- Use Settings to export a JSON backup before moving the site. Treat JSON and CSV files as private. Import replaces the selected ledger after validation and confirmation. CSV exports the current filtered list from Transactions and all records from Settings.
- Hide balance masks amounts in displays. Editing, exporting and challenge amounts can still reveal values. Currency changes relabel amounts without converting. Reminders appear in the app only.
- Reset clears the current mode. No actual money moves.

## Calculations

All ledger amounts use integer hundredths. Entries are applied in date order and then entry order for the same day. Negative balances in any account block the change. General Savings is the default destination. Transfers cancel in the total. Deleting a goal moves its funds and history to General Savings and drops transfers internal to the combined account. Archived funds remain in the total.

Dates use Malaysia time. Monthly savings and comparisons use deposits less withdrawals. Goal suggestions divide the remaining balance by available days including the deadline, rounded up to a sen. Weekly and monthly suggestions use 7 and 30 days, capped at the remaining balance. Forecasts use the selected period’s daily net change. The distribution chart uses balances at period end. Blue calendar cells show deposit intensity and amounts show net change.

Challenge cells are linked directly to transactions. Editing the amount or transaction type releases the cell. Streaks count consecutive deposit days and remain current through the next day. Each badge awards 50 XP once, including when deposits are later undone. Every three badges increase the level.

## Artwork and motion

The sticker poses are extracted from the supplied Dewy Blue Jar sheet. Motion uses gentle CSS transforms, without articulated animation. Sound effects are synthesized with Web Audio. The animation preference and reduced-motion setting disable decorative movement.
