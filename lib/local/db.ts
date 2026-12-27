// Database abstraction. The whole API layer only talks to this tiny interface,
// so the same code runs on the Android device (Capacitor SQLite plugin),
// in a desktop browser during development (sql.js) and in the Node tests.

export type Row = Record<string, any>;
export type Param = string | number | null;

export interface Db {
    all<T = Row>(sql: string, params?: Param[]): Promise<T[]>;
    get<T = Row>(sql: string, params?: Param[]): Promise<T | undefined>;
    run(sql: string, params?: Param[]): Promise<{ changes: number; lastId: number }>;
    /** Several statements without parameters (schema creation etc.). */
    exec(sql: string): Promise<void>;
    /** BEGIN / COMMIT / ROLLBACK around fn. Not re-entrant. */
    transaction<T>(fn: () => Promise<T>): Promise<T>;
    /** Optional hook called after a request finished (browser dev mode persists here). */
    flush?(): Promise<void>;
}

/** Serialises whole API requests so two taps can never interleave inside a transaction. */
export class Mutex {
    private tail: Promise<unknown> = Promise.resolve();
    run<T>(fn: () => Promise<T>): Promise<T> {
        const result = this.tail.then(fn, fn);
        this.tail = result.catch(() => undefined);
        return result;
    }
}
