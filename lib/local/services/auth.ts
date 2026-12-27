import bcrypt from "bcryptjs";
import type { Db, Row } from "../db";
import { HttpError } from "../errors";
import { insert } from "../repo";
import { ser } from "../serialize";
import { ApiContext, ApiResult, json } from "../types";
import { validate } from "../validate";

/** Local "token": there is no server, so the token only names the signed-in user. */
export const tokenFor = (userId: number) => `local-${userId}`;
export const userIdFromToken = (token: string | undefined | null): number | null => {
    const m = /^local-(\d+)$/.exec(token ?? "");
    return m ? Number(m[1]) : null;
};

export const hashPassword = (plain: string) => bcrypt.hash(plain, 10);
export const checkPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);

export async function userCount(db: Db): Promise<number> {
    const r = await db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM users`);
    return r?.c ?? 0;
}

export async function setupStatus({ db }: ApiContext): Promise<ApiResult> {
    return json({ status: true, needs_setup: (await userCount(db)) === 0 });
}

export async function login({ db, body }: ApiContext): Promise<ApiResult> {
    const creds = await validate(db, body, {
        username: "required|string",
        password: "required|string|min:8",
    });
    const user: Row | undefined = await db.get(`SELECT * FROM users WHERE username = ? OR phone = ? LIMIT 1`, [
        creds.username,
        creds.username,
    ]);
    if (!user || !(await checkPassword(creds.password, user.password))) {
        return json({ message: "Invalid credentials", status: false }, 401);
    }
    return json({
        message: "Login successful",
        status: true,
        user: ser("users", user),
        token: tokenFor(user.id),
    });
}

export async function register({ db, body, user }: ApiContext): Promise<ApiResult> {
    const first = (await userCount(db)) === 0;
    if (!first && user?.role !== "Owner") {
        throw new HttpError(403, { message: "Access denied. Only the Owner can add users.", status: false });
    }
    const data = first ? { ...body, role: "Owner" } : body;
    const v = await validate(db, data, {
        username: "required|string|unique:users,username",
        phone: "required|string|unique:users,phone",
        email: "nullable|string|email|unique:users,email",
        password: "required|string|min:8|confirmed",
        role: "required|string|in:Owner,Manager,Employee",
    });
    const id = await insert(db, "users", {
        username: v.username,
        phone: v.phone,
        email: v.email ?? null,
        password: await hashPassword(v.password),
        role: v.role,
    });
    const created = await db.get(`SELECT * FROM users WHERE id = ?`, [id]);
    return json({ message: "User registered successfully", status: true, user: ser("users", created) }, 201);
}

export async function listUsers({ db }: ApiContext): Promise<ApiResult> {
    const rows = await db.all(`SELECT * FROM users ORDER BY id ASC`);
    return json({ status: true, data: rows.map((r) => ser("users", r)) });
}

export async function logout(): Promise<ApiResult> {
    return json({ message: "Logged out successfully", status: true });
}

export async function profile({ user }: ApiContext): Promise<ApiResult> {
    return json({ status: true, user: ser("users", user) });
}
