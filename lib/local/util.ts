// Small helpers shared by the whole local API layer.

/** Money is stored as INTEGER minor units (paisa): 12.50 -> 1250. */
export function toMinor(value: unknown): number {
    const n = Number(value);
    if (!Number.isFinite(n)) throw new Error(`Invalid amount: ${String(value)}`);
    return Math.round(n * 100 + Math.sign(n) * 1e-6);
}

/** 1250 -> "12.50" (what Laravel's decimal:2 cast returned). */
export function fmtMoney(minor: number | null | undefined): string | null {
    if (minor === null || minor === undefined) return null;
    const neg = minor < 0;
    const abs = Math.abs(Math.round(minor));
    return `${neg ? "-" : ""}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

/** 1250 -> 12.5 (plain JS number, used for sums / computed fields). */
export function minorToNumber(minor: number | null | undefined): number {
    return (minor ?? 0) / 100;
}

export function round2(n: number): number {
    return Math.round(n * 100 + Math.sign(n) * 1e-6) / 100;
}

const pad = (n: number, len = 2) => String(n).padStart(len, "0");

/** UTC timestamp in MySQL format: "YYYY-MM-DD HH:MM:SS". */
export function nowTs(d: Date = new Date()): string {
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(
        d.getUTCHours()
    )}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

/** Local calendar date (YYYY-MM-DD) – used for "today". */
export function todayStr(d: Date = new Date()): string {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "2026-01-28 04:28:00" -> "2026-01-28T04:28:00.000000Z" (Laravel JSON datetime). */
export function isoTs(ts: string | null | undefined): string | null {
    if (!ts) return null;
    if (ts.includes("T")) return ts;
    return `${ts.replace(" ", "T")}.000000Z`;
}

/** Laravel `date` cast serialises as midnight UTC. */
export function isoDateCast(date: string | null | undefined): string | null {
    if (!date) return null;
    return `${date.slice(0, 10)}T00:00:00.000000Z`;
}

/**
 * Turn a user supplied date / datetime string into a MySQL style timestamp.
 * "2026-01-28" -> "2026-01-28 00:00:00".
 */
export function parseDateInput(input: string): string {
    const s = String(input).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return `${s} 00:00:00`;
    if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/.test(s) && !/[zZ]|[+-]\d{2}:?\d{2}$/.test(s)) {
        const t = s.replace("T", " ");
        return t.length === 16 ? `${t}:00` : t;
    }
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error(`Invalid date: ${input}`);
    return nowTs(d);
}

export function dateOnly(ts: string): string {
    return ts.slice(0, 10);
}

export function lastDayOfMonth(month: string): string {
    // month = "YYYY-MM"
    const [y, m] = month.split("-").map(Number);
    const d = new Date(Date.UTC(y, m, 0));
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function ucfirst(s: string): string {
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}
