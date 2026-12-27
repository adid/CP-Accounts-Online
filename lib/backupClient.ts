import { createBackup, restoreBackup, validateBackup, BackupFile } from "@/lib/local/backup";
import { getDb, requestMutex } from "@/lib/local/bootstrap";
import { saveAndShare } from "@/lib/native";

const LAST_BACKUP_KEY = "cp_last_backup_at";

export const getLastBackupAt = (): Date | null => {
    try {
        const v = localStorage.getItem(LAST_BACKUP_KEY);
        return v ? new Date(v) : null;
    } catch {
        return null;
    }
};

const pad = (n: number) => String(n).padStart(2, "0");

/** Dumps every table to one JSON file and opens the share sheet (Drive, Files, WhatsApp, e-mail …). */
export async function backupNow(): Promise<{ filename: string; rows: number }> {
    const db = await getDb();
    const backup = await requestMutex.run(() => createBackup(db));
    const d = new Date();
    const filename = `cp-accounts-backup-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}.json`;
    const blob = new Blob([JSON.stringify(backup)], { type: "application/json" });
    await saveAndShare(filename, blob, "Save your CP Accounts backup");
    localStorage.setItem(LAST_BACKUP_KEY, d.toISOString());
    return { filename, rows: Object.values(backup.tables).reduce((s, t) => s + t.length, 0) };
}

export async function readBackupFile(file: File): Promise<BackupFile> {
    const text = await file.text();
    let data: unknown;
    try {
        data = JSON.parse(text);
    } catch {
        throw new Error("This file is not valid JSON.");
    }
    validateBackup(data);
    return data as BackupFile;
}

export async function restoreFromBackup(data: BackupFile): Promise<Record<string, number>> {
    const db = await getDb();
    const counts = await requestMutex.run(() => restoreBackup(db, data));
    await db.flush?.();
    localStorage.setItem(LAST_BACKUP_KEY, new Date().toISOString());
    return counts;
}

export async function tableCounts(): Promise<Record<string, number>> {
    const db = await getDb();
    return requestMutex.run(async () => {
        const out: Record<string, number> = {};
        for (const t of ["products", "suppliers", "purchases", "daily_sales", "transactions"]) {
            const r = await db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM ${t}`);
            out[t] = r?.c ?? 0;
        }
        return out;
    });
}
