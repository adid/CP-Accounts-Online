import type { SQLiteDBConnection } from "@capacitor-community/sqlite";
import { Db, Param, Row } from "./db";

export const DB_NAME = "cp_accounts";

/** Db implementation on the native SQLite plugin (real SQLite file inside the app's private storage). */
export class CapacitorDb implements Db {
    constructor(private readonly conn: SQLiteDBConnection) {}

    async all<T = Row>(sql: string, params: Param[] = []): Promise<T[]> {
        const res = await this.conn.query(sql, params);
        return (res.values ?? []) as T[];
    }

    async get<T = Row>(sql: string, params: Param[] = []): Promise<T | undefined> {
        return (await this.all<T>(sql, params))[0];
    }

    async run(sql: string, params: Param[] = []) {
        // 3rd argument false = do NOT let the plugin wrap this single statement in its own transaction;
        // we open transactions ourselves in transaction().
        const res = await this.conn.run(sql, params, false);
        return { changes: res.changes?.changes ?? 0, lastId: res.changes?.lastId ?? 0 };
    }

    async exec(sql: string): Promise<void> {
        await this.conn.execute(sql, false);
    }

    async transaction<T>(fn: () => Promise<T>): Promise<T> {
        await this.conn.beginTransaction();
        try {
            const result = await fn();
            await this.conn.commitTransaction();
            return result;
        } catch (e) {
            try {
                await this.conn.rollbackTransaction();
            } catch {
                /* nothing active */
            }
            throw e;
        }
    }
}

export async function openNativeDb(): Promise<Db> {
    const { CapacitorSQLite, SQLiteConnection } = await import("@capacitor-community/sqlite");
    const sqlite = new SQLiteConnection(CapacitorSQLite);

    const consistency = await sqlite.checkConnectionsConsistency();
    const isConn = (await sqlite.isConnection(DB_NAME, false)).result;
    const conn =
        consistency.result && isConn
            ? await sqlite.retrieveConnection(DB_NAME, false)
            : await sqlite.createConnection(DB_NAME, false, "no-encryption", 1, false);
    await conn.open();

    try {
        await conn.execute("PRAGMA foreign_keys = ON;", false);
    } catch {
        /* the services delete child rows explicitly, so this is only a safety net */
    }
    return new CapacitorDb(conn);
}
