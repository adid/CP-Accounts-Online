import type { Db, Row } from "../db";
import { HttpError } from "../errors";
import { byIds, findOrFail, getAccount, ids, insert, update } from "../repo";
import { ser, serMany, serProductLite } from "../serialize";
import { ApiContext, ApiResult, json } from "../types";
import { fmtMoney, minorToNumber, nowTs, round2, toMinor } from "../util";
import { CustomRule, validate } from "../validate";

/** daily_sale + sales_items.product + adjustments + user, like Eloquent's with(). */
export async function loadSales(db: Db, rows: Row[], opts: { withUser?: boolean } = {}): Promise<Row[]> {
    if (!rows.length) return [];
    const sids = rows.map((r) => r.id);
    const ph = sids.map(() => "?").join(",");
    const items = await db.all(`SELECT * FROM sales_items WHERE daily_sale_id IN (${ph}) ORDER BY id ASC`, sids);
    const adjustments = await db.all(`SELECT * FROM sales_adjustments WHERE daily_sale_id IN (${ph}) ORDER BY id ASC`, sids);
    const products = await byIds(db, "products", ids(items, "product_id"));
    const users = await byIds(db, "users", ids(rows, "user_id"));

    const itemsBy = new Map<number, Row[]>();
    for (const it of items) {
        const arr = itemsBy.get(it.daily_sale_id) ?? [];
        arr.push({ ...ser("sales_items", it), product: serProductLite(products.get(it.product_id)) });
        itemsBy.set(it.daily_sale_id, arr);
    }
    const adjBy = new Map<number, Row[]>();
    for (const a of adjustments) {
        const arr = adjBy.get(a.daily_sale_id) ?? [];
        arr.push(ser("sales_adjustments", a)!);
        adjBy.set(a.daily_sale_id, arr);
    }
    return rows.map((r) => {
        const out: Row = {
            ...ser("daily_sales", r),
            sales_items: itemsBy.get(r.id) ?? [],
            adjustments: adjBy.get(r.id) ?? [],
        };
        if (opts.withUser !== false) out.user = ser("users", users.get(r.user_id));
        return out;
    });
}

export async function index({ db, query }: ApiContext): Promise<ApiResult> {
    const where: string[] = [];
    const params: string[] = [];
    if ("start_date" in query && "end_date" in query) {
        where.push("date BETWEEN ? AND ?");
        params.push(query.start_date.slice(0, 10), query.end_date.slice(0, 10));
    }
    if ("month" in query) {
        where.push("date LIKE ?");
        params.push(`${query.month}%`);
    }
    const rows = await db.all(
        `SELECT * FROM daily_sales ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY date DESC`,
        params
    );
    return json(await loadSales(db, rows));
}

export async function show({ db, params }: ApiContext): Promise<ApiResult> {
    const row = await findOrFail(db, "daily_sales", params.id);
    const [full] = await loadSales(db, [row], { withUser: false });
    return json(full);
}

const normalizeDate = (body: any) => {
    if (body && typeof body.date === "string" && /^\d{4}-\d{2}-\d{2}/.test(body.date)) {
        return { ...body, date: body.date.slice(0, 10) };
    }
    return body;
};

const transactionTypeRule: CustomRule = (value, attribute, data) => {
    if (!value) return null;
    const index = attribute.split(".")[1];
    const type = data?.adjustments?.[index]?.type;
    if (["expense", "discount", "payment", "due"].includes(type) && value !== "out")
        return `The transaction_type must be 'out' for ${type}.`;
    if (type === "due_bill" && value !== "in") return "The transaction_type must be 'in' for due_bill.";
    if (!["in", "out"].includes(value)) return "The transaction_type must be 'in' or 'out'.";
    return null;
};

const ADJ_TYPES = "in:expense,discount,payment,due,due_bill,other";

async function decreaseStock(db: Db, productId: number, qty: number, touch = true) {
    const inv = await db.get(`SELECT * FROM inventory WHERE product_id = ?`, [productId]);
    if (!inv) return;
    const fields: Row = { current_stock: Math.max(0, round2(inv.current_stock - qty)) };
    if (touch) fields.last_updated = nowTs();
    await update(db, "inventory", inv.id, fields);
}

async function increaseStock(db: Db, productId: number, qty: number, touch = true) {
    const inv = await db.get(`SELECT * FROM inventory WHERE product_id = ?`, [productId]);
    if (!inv) return;
    const fields: Row = { current_stock: round2(inv.current_stock + qty) };
    if (touch) fields.last_updated = nowTs();
    await update(db, "inventory", inv.id, fields);
}

async function insertAdjustments(db: Db, saleId: number, adjustments: Row[] | undefined) {
    for (const a of adjustments ?? []) {
        await insert(db, "sales_adjustments", {
            daily_sale_id: saleId,
            type: a.type,
            transaction_type: a.transaction_type,
            description: a.description,
            amount: toMinor(a.amount),
        });
    }
}

export async function store({ db, body, user }: ApiContext): Promise<ApiResult> {
    const data = normalizeDate(body);
    const v = await validate(db, data, {
        date: "required|date|unique:daily_sales,date",
        opening_cash: "required|numeric|min:0",
        closing_cash: "required|numeric|min:0",
        sales_items: "nullable|array",
        "sales_items.*.product_id": "required_with:sales_items|exists:products,id",
        "sales_items.*.quantity_sold": "required_with:sales_items|integer|min:0",
        "sales_items.*.price_per_unit": "required_with:sales_items|numeric|min:0",
        "sales_items.*.revenue": "required_with:sales_items|numeric|min:0",
        total_sales: "required|numeric|min:0",
        adjustments: "nullable|array",
        "adjustments.*.transaction_type": ["required_with:adjustments", transactionTypeRule],
        "adjustments.*.type": `required_with:adjustments|${ADJ_TYPES}`,
        "adjustments.*.description": "required_with:adjustments|string",
        "adjustments.*.amount": "required_with:adjustments|numeric",
        debit: "required|numeric|min:0",
        credit: "required|numeric|min:0",
        notes: "nullable|string",
    });

    try {
        return await db.transaction(async (): Promise<ApiResult> => {
            const saleId = await insert(db, "daily_sales", {
                date: v.date,
                user_id: user!.id,
                total_sales: toMinor(v.total_sales),
                opening_cash: toMinor(v.opening_cash),
                debit: toMinor(v.debit),
                credit: toMinor(v.credit),
                closing_cash: toMinor(v.closing_cash),
                notes: v.notes ?? null,
            });

            for (const item of (v.sales_items ?? []) as Row[]) {
                const qty = Number(item.quantity_sold);
                const price = toMinor(item.price_per_unit);
                await insert(db, "sales_items", {
                    daily_sale_id: saleId,
                    product_id: Number(item.product_id),
                    quantity_sold: qty,
                    price_per_unit: price,
                    revenue: Math.round(qty * price),
                });
                await decreaseStock(db, Number(item.product_id), qty);
            }

            await insertAdjustments(db, saleId, v.adjustments);

            await getAccount(db);
            await update(db, "my_account", 1, { current_cash_balance: toMinor(v.closing_cash) });

            const [full] = await loadSales(db, [await findOrFail(db, "daily_sales", saleId)]);
            const account = await getAccount(db);
            return json(
                {
                    message: "Daily sales record created successfully",
                    data: full,
                    cash_balance: fmtMoney(account.current_cash_balance),
                },
                201
            );
        });
    } catch (e: any) {
        if (e instanceof HttpError) throw e;
        return json({ message: "Failed to create sales record", error: e.message }, 500);
    }
}

export async function updateSale({ db, params, body, user }: ApiContext): Promise<ApiResult> {
    const sale = await findOrFail(db, "daily_sales", params.id);
    const data = normalizeDate(body);
    const v = await validate(db, data, {
        date: `required|date|unique:daily_sales,date,${params.id}`,
        sales_items: "nullable|array",
        "sales_items.*.product_id": "required_with:sales_items|exists:products,id",
        "sales_items.*.quantity_sold": "required_with:sales_items|integer|min:0",
        "sales_items.*.price_per_unit": "required_with:sales_items|numeric|min:0",
        opening_cash: "required|numeric|min:0",
        debit: "required|numeric|min:0",
        credit: "required|numeric|min:0",
        adjustments: "nullable|array",
        "adjustments.*.type": `required_with:adjustments|${ADJ_TYPES}`,
        "adjustments.*.transaction_type": "required_with:adjustments|in:in,out",
        "adjustments.*.description": "required_with:adjustments|string",
        "adjustments.*.amount": "required_with:adjustments|numeric",
        notes: "nullable|string",
    });

    try {
        return await db.transaction(async (): Promise<ApiResult> => {
            // 1. put the previously sold stock back
            const oldItems = await db.all(`SELECT * FROM sales_items WHERE daily_sale_id = ?`, [sale.id]);
            for (const it of oldItems) await increaseStock(db, it.product_id, it.quantity_sold, false);

            // 2. recompute totals: closing = opening + sales + credit - debit
            const items = (v.sales_items ?? []) as Row[];
            const totalSales = items.reduce((s, it) => s + Math.round(Number(it.quantity_sold) * toMinor(it.price_per_unit)), 0);
            const closing = toMinor(v.opening_cash) + totalSales + toMinor(v.credit) - toMinor(v.debit);

            await update(db, "daily_sales", sale.id, {
                date: v.date,
                user_id: user!.id,
                total_sales: totalSales,
                opening_cash: toMinor(v.opening_cash),
                debit: toMinor(v.debit),
                credit: toMinor(v.credit),
                closing_cash: closing,
                notes: v.notes ?? null,
            });

            // 3. replace items + adjustments, take the new quantities out of stock
            await db.run(`DELETE FROM sales_items WHERE daily_sale_id = ?`, [sale.id]);
            await db.run(`DELETE FROM sales_adjustments WHERE daily_sale_id = ?`, [sale.id]);
            for (const item of items) {
                const qty = Number(item.quantity_sold);
                const price = toMinor(item.price_per_unit);
                await insert(db, "sales_items", {
                    daily_sale_id: sale.id,
                    product_id: Number(item.product_id),
                    quantity_sold: qty,
                    price_per_unit: price,
                    revenue: Math.round(qty * price),
                });
                await decreaseStock(db, Number(item.product_id), qty);
            }
            await insertAdjustments(db, sale.id, v.adjustments);

            await getAccount(db);
            await update(db, "my_account", 1, { current_cash_balance: closing });

            const [full] = await loadSales(db, [await findOrFail(db, "daily_sales", sale.id)]);
            return json({ message: "Daily sales record updated successfully", data: full });
        });
    } catch (e: any) {
        if (e instanceof HttpError) throw e;
        return json({ message: "Failed to update sales record", error: e.message }, 500);
    }
}

export async function destroy({ db, params }: ApiContext): Promise<ApiResult> {
    const sale = await findOrFail(db, "daily_sales", params.id);
    try {
        await db.transaction(async () => {
            const items = await db.all(`SELECT * FROM sales_items WHERE daily_sale_id = ?`, [sale.id]);
            for (const it of items) await increaseStock(db, it.product_id, it.quantity_sold);
            await db.run(`DELETE FROM sales_items WHERE daily_sale_id = ?`, [sale.id]);
            await db.run(`DELETE FROM sales_adjustments WHERE daily_sale_id = ?`, [sale.id]);
            await db.run(`DELETE FROM daily_sales WHERE id = ?`, [sale.id]);
        });
        return json({ message: "Daily sales record deleted successfully" });
    } catch (e: any) {
        return json({ message: "Failed to delete sales record", error: e.message }, 500);
    }
}

export async function monthlySummary({ db, query }: ApiContext): Promise<ApiResult> {
    const month = query.month;
    if (!month) return json({ message: "Month parameter is required" }, 400);
    const rows = await db.all(`SELECT * FROM daily_sales WHERE date LIKE ? ORDER BY date ASC`, [`${month}%`]);
    const sum = (col: string) => minorToNumber(rows.reduce((s, r) => s + r[col], 0));
    return json({
        month,
        total_sales: sum("total_sales"),
        total_debit: sum("debit"),
        total_credit: sum("credit"),
        opening_balance: rows.length ? fmtMoney(rows[0].opening_cash) : 0,
        closing_balance: rows.length ? fmtMoney(rows[rows.length - 1].closing_cash) : 0,
        days_recorded: rows.length,
        daily_records: serMany("daily_sales", rows),
    });
}
