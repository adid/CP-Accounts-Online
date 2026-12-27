import { Db, Param, Row } from "./db";

/**
 * Db implementation on top of sql.js (SQLite compiled to WebAssembly).
 * Used by the Node tests and by the desktop-browser development mode.
 * The Android app itself uses the native Capacitor SQLite plugin (see capacitor-db.ts).
 */
export class SqlJsDb implements Db {
    private inTx = false;
    constructor(private readonly database: any, private readonly onPersist?: (bytes: Uint8Array) => Promise<void> | void) {}

    async all<T = Row>(sql: string, params: Param[] = []): Promise<T[]> {
        const stmt = this.database.prepare(sql);
        try {
            stmt.bind(params);
            const rows: T[] = [];
            while (stmt.step()) rows.push(stmt.getAsObject() as T);
            return rows;
        } finally {
            stmt.free();
        }
    }

    async get<T = Row>(sql: string, params: Param[] = []): Promise<T | undefined> {
        return (await this.all<T>(sql, params))[0];
    }

    async run(sql: string, params: Param[] = []) {
        this.database.run(sql, params);
        const changes = this.database.getRowsModified() as number;
        const res = this.database.exec("SELECT last_insert_rowid() AS id");
        const lastId = res.length ? Number(res[0].values[0][0]) : 0;
        return { changes, lastId };
    }

    async exec(sql: string): Promise<void> {
        this.database.exec(sql);
    }

    async transaction<T>(fn: () => Promise<T>): Promise<T> {
        if (this.inTx) throw new Error("Nested transactions are not supported");
        this.inTx = true;
        this.database.run("BEGIN");
        try {
            const result = await fn();
            this.database.run("COMMIT");
            return result;
        } catch (e) {
            try {
                this.database.run("ROLLBACK");
            } catch {
                /* already rolled back */
            }
            throw e;
        } finally {
            this.inTx = false;
        }
    }

    async flush(): Promise<void> {
        if (this.onPersist) await this.onPersist(this.database.export());
    }
}
