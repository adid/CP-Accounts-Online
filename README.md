# CP Accounts – Android (offline) edition

The Laravel + MySQL + Next.js app, repackaged as a single Android app. Everything runs on the tablet:
no server, no internet, no hosting. Data lives in a SQLite database inside the app.

```
Next.js screens (unchanged look & feel)
      │  axios.get("/products") …            ← existing code, untouched
      ▼
lib/local/adapter.ts      axios adapter – answers requests locally instead of over HTTP
      ▼
lib/local/router.ts       same routes / validation / roles as the Laravel controllers
lib/local/services/*.ts   the controller logic (purchases, sales, accounts …)
      ▼
lib/local/db.ts           tiny DB interface
      ├─ capacitor-db.ts  native SQLite (@capacitor-community/sqlite)  ← Android
      └─ web-db.ts        sql.js in the browser                        ← `npm run dev` only
```

## 1. One-time setup on your PC

* Node.js **22+**
* Android Studio (latest stable) – it installs the Android SDK and a JDK. Open it once and let it finish.
* On the tablet: Settings → About → tap *Build number* 7× → Developer options → enable **USB debugging**.

```bash
npm install
```

## 2. Run it on the tablet (development)

```bash
npm run build            # exports the web app to ./out
npx cap sync android     # copies ./out + plugins into the Android project
npx cap run android      # pick your tablet; or use `npx cap open android` and press ▶ in Android Studio
```

Shortcut: `npm run android` = build + sync + open Android Studio.

## 3. Make the APK you install for real use

1. `npm run build && npx cap sync android && npx cap open android`
2. Android Studio → **Build → Generate Signed App Bundle / APK… → APK**
3. *Create new…* keystore. **Keep the `.jks` file and its passwords in a safe place (and outside the tablet).**
   You need the *same* key for every future update – a different key forces an uninstall, which erases the data.
4. Choose **release**, finish. The APK is in `android/app/release/`.
5. Copy it to the tablet (USB / Drive), open it, allow “install unknown apps”.

To update later: bump `versionCode`/`versionName` in `android/app/build.gradle`, rebuild with the same key and
install over the old app – the data stays.

## 4. First start

The first screen asks you to create the **Owner** login (there are no default users). Add Managers /
Employees under **Users** (Owner only). Employees cannot open *Products* (same rule as before).

## 5. Backups – read this

The data exists **only** on the tablet. Factory reset, “Clear data”, uninstalling, a lost or broken tablet = data gone.

* **Backup & Restore** page → *Create backup now* → the Android share sheet opens → save to Google Drive / Files
  or send to yourself. The app reminds you after 7 days without a backup.
* Do it at least weekly, and always before updating or resetting the tablet.
* On a new tablet: install the APK, create any temporary Owner, then *Restore* the file and sign in with your real login.

## 6. Moving your existing MySQL data to the tablet

1. Copy `tools/ExportAndroidBackup.php` to `app/Console/Commands/` in the Laravel project.
2. `php artisan export:android-backup`
3. Move `storage/app/cp-accounts-laravel-export.json` to the tablet.
4. In the app: Backup & Restore → *Choose backup file…* – users keep their old passwords.

(The importer ignores tables the app doesn't have, converts decimals to whole paisa and keeps all IDs.
This script was written against your schema but has not been run against a live MySQL database – check the row
counts it prints against your database before relying on it.)

## 7. Developing without a tablet

```bash
npm run dev       # copies sql.js to public/sqljs and starts Next; data lives in the browser's IndexedDB
npm test          # API tests on real SQLite (sql.js) – 13 tests
npm run typecheck
```

Browser mode is for development only; the Android app always uses the native SQLite plugin.

## 8. Changing the database later

Never edit an existing migration in `lib/local/schema.ts`. Append a new `{ version: 2, sql: "ALTER TABLE …" }`
entry; it runs once on the next app start. Add new money columns to `MONEY_COLUMNS` and new tables to `TABLE_ORDER`
so backups include them.

## 9. What changed compared with the Laravel version

| Area | Change |
|---|---|
| Money | Stored as whole paisa (integers) – no floating point drift. API output is still `"12.50"` strings like before. |
| Login | Local only. First-run Owner setup instead of seeded users. Username **or phone** works. |
| Sales detail | `/sales/[id]` → `/sales/view?id=…` (static export has no dynamic routes). |
| PDF / Excel / receipt | Generated on the device and shared via the Android share sheet (`<a download>` and `window.print()` don't work in the WebView). |
| Inventory API | Returns stock/levels as numbers; unit = selling unit; `purchase_price` = buying price (the old code read renamed columns and returned `"pcs"` / `0`). Fixes the dashboard “Total Stock” text-concatenation and out-of-stock counts. |
| Layout | Sidebar is a slide-over drawer on phones (< 768 px), unchanged on tablets. |
| Added | Backup & Restore page, backup reminder, Users page, first-run setup. |
| Removed | `BankTransactionsTab.tsx` (unused, referenced the old transaction schema and failed type-checking). |
| Next.js | 16.0.0 → 16.4.2 (security advisory). |

Behaviour deliberately kept from the original: deleting/editing a purchase does not reverse stock or supplier
dues; deleting a product also deletes its sales line items; overpaying a supplier can make dues negative.

## 10. Not tested on a real device

Automated tests cover the whole API layer on SQLite, and the built web app was exercised end-to-end in headless
Chromium (setup, login, restore, all screens, exports). The native pieces – the SQLite plugin wrapper
(`lib/local/capacitor-db.ts`), the share sheet and the WebView – could not be run where this was built (no Android
SDK). Test these first on the tablet: sign in, add a product, purchase, a daily sale, *Create backup now*,
inventory PDF, then force-close and reopen the app to confirm the data is still there.
