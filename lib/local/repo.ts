import type { Db, Param, Row } from "./db";
import { notFound } from "./errors";
import { nowTs } from "./util";

const modelName = (table: string) =>
    ({
        users: "User",
        suppliers: "Supplier",
        products: "Product",
        purchases: "Purchase",
        purchase_products: "PurchaseProduct",
        inventory: "Inventory",
        daily_sales: "DailySale",
        sales_items: "SalesItem",
        sales_adjustments: "SalesAdjustment",
        supplier_payments: "SupplierPayment",
        transactions: "Transaction",
        my_account: "MyAccount",
    }[table] ?? table);

export async function findOrFail(db: Db, table: string, id: string | number): Promise<Row> {
    const row = await db.get(`SELECT * FROM ${table} WHERE id = ?`, [Number(id)]);
    if (!row) throw notFound(modelName(table), id);
    return row;
}

export async function insert(db: Db, table: string, data: Row, opts: { timestamps?: boolean } = {}): Promise<number> {
    const now = nowTs();
    const row: Row = { ...data };
    if (opts.timestamps !== false) {
        row.created_at = row.created_at ?? now;
        row.updated_at = row.updated_at ?? now;
    }
    const cols = Object.keys(row);
    const res = await db.run(
        `INSERT INTO ${table} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`,
        cols.map((c) => (row[c] === undefined ? null : row[c])) as Param[]
    );
    return res.lastId;
}

export async function update(db: Db, table: string, id: number, data: Row): Promise<void> {
    const row: Row = { ...data, updated_at: nowTs() };
    const cols = Object.keys(row);
    await db.run(
        `UPDATE ${table} SET ${cols.map((c) => `${c} = ?`).join(", ")} WHERE id = ?`,
        [...cols.map((c) => (row[c] === undefined ? null : row[c])), id] as Param[]
    );
}

export function pick<T extends Row>(obj: T, keys: string[]): Row {
    const out: Row = {};
    for (const k of keys) if (k in obj && obj[k] !== undefined) out[k] = obj[k];
    return out;
}

/** MyAccount::getInstance() – the single business account row (id = 1). */
export async function getAccount(db: Db): Promise<Row> {
    let row = await db.get(`SELECT * FROM my_account WHERE id = 1`);
    if (!row) {
        await insert(db, "my_account", { id: 1, owner_name: "Business Owner", current_cash_balance: 0, bank_balance: 0 });
        row = await db.get(`SELECT * FROM my_account WHERE id = 1`);
    }
    return row!;
}

export async function addCash(db: Db, amountMinor: number): Promise<void> {
    const acc = await getAccount(db);
    await update(db, "my_account", 1, { current_cash_balance: acc.current_cash_balance + amountMinor });
}

export async function deductCash(db: Db, amountMinor: number): Promise<void> {
    const acc = await getAccount(db);
    if (acc.current_cash_balance < amountMinor) throw new Error("Insufficient cash balance");
    await update(db, "my_account", 1, { current_cash_balance: acc.current_cash_balance - amountMinor });
}

export function ids(rows: Row[], col: string): number[] {
    return [...new Set(rows.map((r) => r[col]).filter((v) => v !== null && v !== undefined))] as number[];
}

export async function byIds(db: Db, table: string, idList: number[]): Promise<Map<number, Row>> {
    const map = new Map<number, Row>();
    if (!idList.length) return map;
    const rows = await db.all(`SELECT * FROM ${table} WHERE id IN (${idList.map(() => "?").join(",")})`, idList);
    for (const r of rows) map.set(r.id, r);
    return map;
}
