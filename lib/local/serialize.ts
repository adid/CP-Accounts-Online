import type { Row } from "./db";
import { fmtMoney, isoDateCast, isoTs } from "./util";
import { MONEY_COLUMNS } from "./schema";

/**
 * Converts a SQLite row to the JSON your frontend already expects from Laravel:
 *   decimal(…,2) casts  -> "12.50" strings
 *   datetime            -> "2026-01-28T04:28:00.000000Z"
 *   `date` casts        -> "2026-01-28T00:00:00.000000Z"
 */
type Spec = { dec2?: string[]; iso?: string[]; dateCast?: string[]; hidden?: string[] };
const TS = ["created_at", "updated_at"];

const SPECS: Record<string, Spec> = {
    users: { hidden: ["password", "remember_token"], iso: [...TS, "email_verified_at"] },
    suppliers: { iso: TS },
    products: { iso: TS },
    purchases: { iso: TS },
    purchase_products: { dec2: ["quantity"], iso: TS },
    inventory: { dec2: ["current_stock", "min_level", "max_level"], iso: [...TS, "last_updated"] },
    daily_sales: { dateCast: ["date"], iso: TS },
    sales_items: { iso: TS },
    sales_adjustments: { iso: TS },
    supplier_payments: { dateCast: ["payment_date"], iso: TS },
    transactions: { dateCast: ["transaction_date"], iso: TS },
    my_account: { iso: TS },
};

export function ser(table: string, row: Row | undefined | null): Row | null {
    if (!row) return null;
    const spec = SPECS[table] ?? {};
    const out: Row = { ...row };
    for (const c of MONEY_COLUMNS[table] ?? []) if (c in out) out[c] = fmtMoney(out[c]);
    for (const c of spec.dec2 ?? []) if (c in out && out[c] !== null && out[c] !== undefined) out[c] = Number(out[c]).toFixed(2);
    for (const c of spec.iso ?? []) if (c in out) out[c] = isoTs(out[c]);
    for (const c of spec.dateCast ?? []) if (c in out) out[c] = isoDateCast(out[c]);
    for (const c of spec.hidden ?? []) delete out[c];
    return out;
}

/** Product JSON without the (large) photo – used where products are nested in purchases, sales, etc. */
export function serProductLite(row: Row | undefined | null): Row | null {
    const out = ser("products", row);
    if (out) delete out.image_url;
    return out;
}

export function serMany(table: string, rows: Row[]): Row[] {
    return rows.map((r) => ser(table, r)!);
}
