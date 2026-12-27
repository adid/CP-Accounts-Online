import type { Db, Row } from "../db";
import { findOrFail, update } from "../repo";
import { ser, serProductLite } from "../serialize";
import { ApiContext, ApiResult, json } from "../types";
import { fmtMoney, nowTs } from "../util";
import { validate } from "../validate";

const stockStatus = (stock: number, min: number | null): string => {
    if (stock === 0) return "Out of Stock";
    if (min !== null && stock < min) return "Low Stock";
    return "In Stock";
};

/** Inventory joined with its product – used by the list and by PDF/Excel exports. */
export async function inventoryRows(db: Db) {
    const rows = await db.all(
        `SELECT i.*, p.name AS p_name, p.category AS p_category, p.brand AS p_brand,
                p.buying_unit AS p_buying_unit, p.selling_unit AS p_selling_unit,
                p.selling_price AS p_selling_price, p.buying_price AS p_buying_price
         FROM inventory i LEFT JOIN products p ON p.id = i.product_id`
    );
    return rows
        .map((r) => ({
            raw: r,
            product_id: r.product_id as number,
            current_stock: Number(r.current_stock),
            min_level: r.min_level === null ? null : Number(r.min_level),
            max_level: r.max_level === null ? null : Number(r.max_level),
            last_updated: r.last_updated as string | null,
            product_name: (r.p_name ?? "Unknown") as string,
            category: (r.p_category ?? "Uncategorized") as string,
            brand: (r.p_brand ?? "Unknown") as string,
            // Stock is counted in selling units (that is what purchases add and sales remove).
            unit: (r.p_selling_unit || r.p_buying_unit || "pcs") as string,
            selling_price_minor: (r.p_selling_price ?? 0) as number,
            purchase_price_minor: (r.p_buying_price ?? 0) as number,
        }))
        .sort((a, b) => a.product_name.localeCompare(b.product_name, undefined, { sensitivity: "base" }));
}

export async function index({ db }: ApiContext): Promise<ApiResult> {
    const rows = await inventoryRows(db);
    const data = rows.map((r) => ({
        product_id: r.product_id,
        // numbers (the frontend declares them as numbers; the old "40.00" strings broke === 0 / < checks)
        current_stock: r.current_stock,
        min_level: r.min_level,
        max_level: r.max_level,
        last_updated: ser("inventory", r.raw)!.last_updated,
        product_name: r.product_name,
        category: r.category,
        brand: r.brand,
        unit: r.unit,
        selling_price: fmtMoney(r.selling_price_minor),
        purchase_price: fmtMoney(r.purchase_price_minor),
    }));
    return json({ message: "Inventory retrieved successfully", status: true, data });
}

export async function updateLevels({ db, params, body }: ApiContext): Promise<ApiResult> {
    const v = await validate(db, body, {
        min_level: "nullable|numeric|min:0",
        max_level: "nullable|numeric|min:0",
    });
    const inv = await db.get(`SELECT * FROM inventory WHERE product_id = ?`, [Number(params.productId)]);
    if (!inv) return json({ message: "Inventory record not found for this product", status: false }, 404);

    await update(db, "inventory", inv.id, {
        min_level: v.min_level != null ? Number(v.min_level) : 1,
        max_level: v.max_level != null ? Number(v.max_level) : null,
        last_updated: nowTs(),
    });
    const fresh = await findOrFail(db, "inventory", inv.id);
    const product = await db.get(`SELECT * FROM products WHERE id = ?`, [fresh.product_id]);
    return json({
        message: "Inventory updated successfully",
        status: true,
        data: { ...ser("inventory", fresh), product: serProductLite(product) },
    });
}

export async function destroyInventory({ db, params }: ApiContext): Promise<ApiResult> {
    // The original route table points DELETE /inventory/{productId} at a method that never existed.
    // Removing the stock row for a product is the obvious meaning, so that is what it does here.
    const inv = await db.get(`SELECT * FROM inventory WHERE product_id = ?`, [Number(params.productId)]);
    if (!inv) return json({ message: "Inventory record not found for this product", status: false }, 404);
    await db.run(`DELETE FROM inventory WHERE id = ?`, [inv.id]);
    return json({ message: "Inventory record deleted successfully", status: true });
}

export interface ExportRow {
    product_name: string;
    category: string;
    brand: string;
    unit: string;
    current_stock: number;
    min_level: number | null;
    max_level: number | null;
    selling_price: number;
    purchase_price: number;
    status: string;
}

/** Data behind the inventory PDF / Excel export (grouped by category in the exporter). */
export async function exportRows(db: Db): Promise<ExportRow[]> {
    const rows = await inventoryRows(db);
    return rows
        .map((r) => ({
            product_name: r.product_name,
            category: r.category,
            brand: r.brand,
            unit: r.unit,
            current_stock: r.current_stock,
            min_level: r.min_level,
            max_level: r.max_level,
            selling_price: r.selling_price_minor / 100,
            purchase_price: r.purchase_price_minor / 100,
            status: stockStatus(r.current_stock, r.min_level),
        }))
        .sort((a, b) => a.category.localeCompare(b.category) || a.product_name.localeCompare(b.product_name));
}

export type { Row };
