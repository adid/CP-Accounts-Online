import { createRequire } from "node:module";
import { SqlJsDb } from "../lib/local/sqljs-db";
import { migrate } from "../lib/local/schema";
import { handleRequest } from "../lib/local/router";
import type { Db } from "../lib/local/db";

const require = createRequire(import.meta.url);
let SQL: any;

export async function newDb(): Promise<Db> {
    if (!SQL) {
        const initSqlJs = require("sql.js");
        SQL = await initSqlJs();
    }
    const raw = new SQL.Database();
    raw.run("PRAGMA foreign_keys = ON");
    const db = new SqlJsDb(raw);
    await migrate(db);
    return db;
}

export function client(db: Db) {
    let token: string | null = null;
    const call = async (method: string, path: string, body?: any, query?: Record<string, string>) => {
        const res = await handleRequest(db, { method, path, body, query, token });
        return res;
    };
    return {
        call,
        get: (p: string, q?: Record<string, string>) => call("GET", p, undefined, q),
        post: (p: string, b?: any) => call("POST", p, b),
        put: (p: string, b?: any) => call("PUT", p, b),
        del: (p: string) => call("DELETE", p),
        setToken: (t: string | null) => (token = t),
        async setupOwner() {
            const r = await call("POST", "/auth/register", {
                username: "owner",
                phone: "01700000000",
                password: "secret123",
                password_confirmation: "secret123",
            });
            const l = await call("POST", "/auth/login", { username: "owner", password: "secret123" });
            token = l.body.token;
            return { register: r, login: l };
        },
    };
}
