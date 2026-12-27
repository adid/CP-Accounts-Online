import type { Db, Row } from "./db";
import { MONEY_COLUMNS, TABLE_ORDER } from "./schema";
import { nowTs, toMinor } from "./util";

/**
 * Backup = one JSON file with every table.
 *   source "android": money is already in minor units (what this app writes)
 *   source "laravel": rows exported straight from your old MySQL (decimals like "12.50"),
 *                     see tools/ExportAndroidBackup.php
 */
export interface BackupFile {
    app: "cp-accounts";
    format: 1;
    source: "android" | "laravel";
    exported_at: string;
    tables: Record<string, Row[]>;
}

export async function createBackup(db: Db): Promise<BackupFile> {
    const tables: Record<string, Row[]> = {};
    for (const t of TABLE_ORDER) tables[t] = await db.all(`SELECT * FROM ${t} ORDER BY id ASC`);
    return { app: "cp-accounts", format: 1, source: "android", exported_at: nowTs(), tables };
}

export function validateBackup(data: any): asserts data is BackupFile {
    if (!data || data.app !== "cp-accounts" || data.format !== 1 || typeof data.tables !== "object") {
        throw new Error("This is not a CP Accounts backup file.");
    }
    if (data.source !== "android" && data.source !== "laravel") throw new Error("Unknown backup source.");
    if (!Array.isArray(data.tables.users) || data.tables.users.length === 0) {
        throw new Error("The backup contains no users – refusing to restore it.");
    }
}

const SKIP_LARAVEL_COLS = new Set(["email_verified_at"]);

function convertRow(table: string, row: Row, source: "android" | "laravel", columns: Set<string>): Row {
    const out: Row = {};
    for (const [k, v] of Object.entries(row)) {
        if (!columns.has(k)) continue; // ignore columns this app does not have
        if (source === "laravel" && SKIP_LARAVEL_COLS.has(k) && v === null) {
            out[k] = null;
            continue;
        }
        out[k] = v;
    }
    if (source === "laravel") {
        for (const c of MONEY_COLUMNS[table] ?? []) {
            if (c in out && out[c] !== null && out[c] !== undefined) out[c] = toMinor(out[c]);
        }
        if (table === "daily_sales" && typeof out.date === "string") out.date = out.date.slice(0, 10);
        for (const dc of ["payment_date", "transaction_date"]) {
            if (typeof out[dc] === "string") out[dc] = out[dc].slice(0, 10);
        }
    }
    return out;
}

/** Replaces ALL data with the contents of the backup (single transaction – all or nothing). */
export async function restoreBackup(db: Db, data: BackupFile): Promise<Record<string, number>> {
    validateBackup(data);
    const counts: Record<string, number> = {};
    await db.transaction(async () => {
        for (const t of [...TABLE_ORDER].reverse()) await db.run(`DELETE FROM ${t}`);
        await db.run(`DELETE FROM sqlite_sequence`);

        for (const t of TABLE_ORDER) {
            const rows = data.tables[t] ?? [];
            const colInfo = await db.all<{ name: string }>(`SELECT name FROM pragma_table_info('${t}')`);
            const columns = new Set(colInfo.map((c) => c.name));
            counts[t] = 0;
            for (const raw of rows) {
                const row = convertRow(t, raw, data.source, columns);
                const cols = Object.keys(row);
                if (!cols.length) continue;
                await db.run(
                    `INSERT INTO ${t} (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`,
                    cols.map((c) => (row[c] === undefined ? null : row[c]))
                );
                counts[t]++;
            }
        }
    });
    return counts;
}
