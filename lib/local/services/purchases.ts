import type { Db, Row } from "../db";
import { HttpError } from "../errors";
import { byIds, findOrFail, ids, insert, pick, update } from "../repo";
import { ser, serProductLite } from "../serialize";
import { ApiContext, ApiResult, json } from "../types";
import { nowTs, parseDateInput, round2, toMinor } from "../util";
import { validate } from "../validate";

/** Purchase + supplier + user + purchase_products.product, like Eloquent's with(). */
export async function loadPurchases(db: Db, rows: Row[]): Promise<Row[]> {
    if (!rows.length) return [];
    const suppliers = await byIds(db, "suppliers", ids(rows, "supplier_id"));
    const users = await byIds(db, "users", ids(rows, "user_id"));
    const pids = rows.map((r) => r.id);
    const lines = await db.all(
        `SELECT * FROM purchase_products WHERE purchase_id IN (${pids.map(() => "?").join(",")}) ORDER BY id ASC`,
        pids
    );
    const products = await byIds(db, "products", ids(lines, "product_id"));
    const linesBy = new Map<number, Row[]>();
    for (const l of lines) {
        const arr = linesBy.get(l.purchase_id) ?? [];
        arr.push({ ...ser("purchase_products", l), product: serProductLite(products.get(l.product_id)) });
        linesBy.set(l.purchase_id, arr);
    }
    return rows.map((r) => ({
        ...ser("purchases", r),
        supplier: ser("suppliers", suppliers.get(r.supplier_id)),
        user: ser("users", users.get(r.user_id)),
        purchase_products: linesBy.get(r.id) ?? [],
    }));
}

export async function index({ db }: ApiContext): Promise<ApiResult> {
    const rows = await db.all(`SELECT * FROM purchases ORDER BY created_at DESC, id DESC`);
    return json({ message: "Purchases retrieved successfully", status: true, data: await loadPurchases(db, rows) });
}

export async function show({ db, params }: ApiContext): Promise<ApiResult> {
    const row = await findOrFail(db, "purchases", params.id);
    const [full] = await loadPurchases(db, [row]);
    return json({ message: "Purchase retrieved successfully", status: true, data: full });
}

/** Adds bought quantity (in selling units) to the inventory row of the product. */
async function updateInventory(db: Db, productId: number, quantity: number): Promise<void> {
    const product = await db.get(`SELECT * FROM products WHERE id = ?`, [productId]);
    if (!product || !product.selling_unit_per_buying_unit || product.selling_unit_per_buying_unit <= 0) return;

    const increase = round2(quantity * product.selling_unit_per_buying_unit);
    const inv = await db.get(`SELECT * FROM inventory WHERE product_id = ?`, [productId]);
    const now = nowTs();
    if (inv) {
        await update(db, "inventory", inv.id, { current_stock: round2(inv.current_stock + increase), last_updated: now });
    } else {
        await insert(db, "inventory", {
            product_id: productId,
            current_stock: increase,
            min_level: 1,
            max_level: null,
            last_updated: now,
        });
    }
}

export async function store({ db, body, user }: ApiContext): Promise<ApiResult> {
    const v = await validate(db, body, {
        supplier_id: "required|exists:suppliers,id",
        products: "required|array|min:1",
        "products.*.product_id": "required|exists:products,id",
        "products.*.quantity": "required|numeric|min:0.01",
        "products.*.unit_price": "required|numeric|min:0",
        "products.*.total": "required|numeric|min:0",
        extras: "nullable|numeric|min:0",
        subtotal: "required|numeric|min:0",
        discount: "nullable|numeric|min:0",
        date: "nullable|date",
    });

    try {
        return await db.transaction(async (): Promise<ApiResult> => {
            const productCost = v.products.reduce((s: number, p: Row) => s + toMinor(p.total), 0);
            const extras = toMinor(v.extras ?? 0);
            const discount = toMinor(v.discount ?? 0);
            const subtotal = productCost + extras;
            const total = subtotal - discount;

            const createdAt = v.date ? parseDateInput(v.date) : nowTs();
            const purchaseId = await insert(db, "purchases", {
                user_id: user!.id,
                supplier_id: Number(v.supplier_id),
                extras,
                subtotal,
                discount,
                total,
                due: total,
                payment_status: "due",
                created_at: createdAt,
                updated_at: nowTs(),
            });

            for (const p of v.products as Row[]) {
                const qty = Number(p.quantity);
                const unit = toMinor(p.unit_price);
                await insert(db, "purchase_products", {
                    purchase_id: purchaseId,
                    product_id: Number(p.product_id),
                    quantity: qty,
                    unit_price: unit,
                    total: Math.round(qty * unit),
                });
                await updateInventory(db, Number(p.product_id), qty);
            }

            await db.run(`UPDATE suppliers SET dues = dues + ?, updated_at = ? WHERE id = ?`, [
                total,
                nowTs(),
                Number(v.supplier_id),
            ]);

            const [full] = await loadPurchases(db, [await findOrFail(db, "purchases", purchaseId)]);
            return json({ message: "Purchase created successfully", status: true, data: full }, 201);
        });
    } catch (e: any) {
        if (e instanceof HttpError) throw e;
        return json({ message: "Failed to create purchase: " + e.message, status: false }, 500);
    }
}

export async function updatePurchase({ db, params, body }: ApiContext): Promise<ApiResult> {
    const purchase = await findOrFail(db, "purchases", params.id);
    const v = await validate(db, body, {
        supplier_id: "sometimes|exists:suppliers,id",
        extras: "nullable|numeric|min:0",
        discount: "nullable|numeric|min:0",
        products: "sometimes|array|min:1",
        "products.*.product_id": "required_with:products|exists:products,id",
        "products.*.quantity": "required_with:products|numeric|min:0.01",
        "products.*.unit_price": "required_with:products|numeric|min:0",
    });

    try {
        return await db.transaction(async (): Promise<ApiResult> => {
            const fields: Row = pick(v, ["supplier_id", "extras", "discount"]);
            if ("extras" in fields) fields.extras = toMinor(fields.extras ?? 0);
            if ("discount" in fields) fields.discount = toMinor(fields.discount ?? 0);

            if (v.products) {
                const lines = (v.products as Row[]).map((p) => {
                    const qty = Number(p.quantity);
                    const unit = toMinor(p.unit_price);
                    return { product_id: Number(p.product_id), quantity: qty, unit_price: unit, total: Math.round(qty * unit) };
                });
                const productCost = lines.reduce((s, l) => s + l.total, 0);
                const extras = v.extras != null ? toMinor(v.extras) : purchase.extras;
                const discount = v.discount != null ? toMinor(v.discount) : purchase.discount;
                const subtotal = productCost + extras;
                const total = subtotal - discount;
                Object.assign(fields, { extras, subtotal, total, due: total });

                await db.run(`DELETE FROM purchase_products WHERE purchase_id = ?`, [purchase.id]);
                for (const l of lines) await insert(db, "purchase_products", { purchase_id: purchase.id, ...l });
            }

            if (Object.keys(fields).length) await update(db, "purchases", purchase.id, fields);
            const [full] = await loadPurchases(db, [await findOrFail(db, "purchases", purchase.id)]);
            return json({ message: "Purchase updated successfully", status: true, data: full });
        });
    } catch (e: any) {
        if (e instanceof HttpError) throw e;
        return json({ message: "Failed to update purchase", status: false }, 500);
    }
}

export async function destroy({ db, params }: ApiContext): Promise<ApiResult> {
    await findOrFail(db, "purchases", params.id);
    await db.transaction(async () => {
        await db.run(`DELETE FROM purchase_products WHERE purchase_id = ?`, [Number(params.id)]);
        await db.run(`DELETE FROM purchases WHERE id = ?`, [Number(params.id)]);
    });
    return json({ message: "Purchase deleted successfully", status: true });
}
