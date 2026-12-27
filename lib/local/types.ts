import type { Db, Row } from "./db";

export interface ApiContext {
    db: Db;
    /** Logged-in user row (without password stripped – never serialise it directly). */
    user: Row | null;
    params: Record<string, string>;
    query: Record<string, string>;
    body: any;
}

export interface ApiResult {
    status: number;
    body: any;
}

export const json = (body: any, status = 200): ApiResult => ({ status, body });
