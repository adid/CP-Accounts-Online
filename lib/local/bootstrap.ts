import { Capacitor } from "@capacitor/core";
import { Db, Mutex } from "./db";
import { migrate } from "./schema";

let dbPromise: Promise<Db> | null = null;

/** Opens (once) and migrates the database. Safe to call from anywhere. */
export function getDb(): Promise<Db> {
    if (!dbPromise) {
        dbPromise = (async () => {
            const db = Capacitor.isNativePlatform()
                ? await (await import("./capacitor-db")).openNativeDb()
                : await (await import("./web-db")).openWebDb();
            await migrate(db);
            return db;
        })().catch((e) => {
            dbPromise = null; // allow a retry on the next request
            throw e;
        });
    }
    return dbPromise;
}

/** All API requests (and backup/restore) run through this so they can never interleave. */
export const requestMutex = new Mutex();
