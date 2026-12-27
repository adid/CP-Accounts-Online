import type { Db } from "./db";
import { SqlJsDb } from "./sqljs-db";

/**
 * DEVELOPMENT ONLY – lets you run `npm run dev` in a desktop browser.
 * Data lives in the browser's IndexedDB. The Android app never uses this file.
 * Needs public/sqljs/ which `npm run dev` creates (scripts/copy-sqljs.mjs).
 */
const IDB_NAME = "cp-accounts-dev";
const STORE = "kv";
const KEY = "sqlite";

function idb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => req.result.createObjectStore(STORE);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}

async function idbGet(): Promise<Uint8Array | undefined> {
    const db = await idb();
    return new Promise((resolve, reject) => {
        const r = db.transaction(STORE).objectStore(STORE).get(KEY);
        r.onsuccess = () => resolve(r.result as Uint8Array | undefined);
        r.onerror = () => reject(r.error);
    });
}

async function idbPut(bytes: Uint8Array): Promise<void> {
    const db = await idb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).put(bytes, KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

function loadScript(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
        if ((window as any).initSqlJs) return resolve();
        const s = document.createElement("script");
        s.src = src;
        s.onload = () => resolve();
        s.onerror = () => reject(new Error(`Could not load ${src}. Run "npm run dev" (it copies sql.js into public/sqljs).`));
        document.head.appendChild(s);
    });
}

export async function openWebDb(): Promise<Db> {
    await loadScript("/sqljs/sql-wasm.js");
    const SQL = await (window as any).initSqlJs({ locateFile: (f: string) => `/sqljs/${f}` });
    const saved = await idbGet();
    const raw = saved ? new SQL.Database(saved) : new SQL.Database();
    raw.run("PRAGMA foreign_keys = ON");
    return new SqlJsDb(raw, idbPut);
}
