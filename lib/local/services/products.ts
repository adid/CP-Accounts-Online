import type { Db, Row } from "../db";
import { findOrFail, insert, pick, update } from "../repo";
import { ser, serMany } from "../serialize";
import { ApiContext, ApiResult, json } from "../types";
import { toMinor } from "../util";
import { validate } from "../validate";

// A photo is stored as a small JPEG data URL (see lib/imageResize.ts); links / paths are still accepted.
const IMAGE_RULE = "nullable|string|max:400000";

const FIELDS = [
    "name",
    "category",
    "brand",
    "buying_unit",
    "buying_price",
    "selling_unit",
    "selling_price",
    "selling_unit_per_buying_unit",
    "image_url",
    "description",
];

function toDbProduct(v: Row): Row {
    const out = pick(v, FIELDS);
    if ("buying_price" in out) out.buying_price = toMinor(out.buying_price);
    if ("selling_price" in out) out.selling_price = toMinor(out.selling_price);
    if ("selling_unit_per_buying_unit" in out && out.selling_unit_per_buying_unit !== null)
        out.selling_unit_per_buying_unit = Math.round(Number(out.selling_unit_per_buying_unit));
    return out;
}

/** Same shape as Laravel's LengthAwarePaginator JSON. */
function paginate(items: Row[], total: number, page: number, perPage: number, basePath: string) {
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const url = (p: number) => `${basePath}?page=${p}`;
    const links = [
        { url: page > 1 ? url(page - 1) : null, label: "&laquo; Previous", active: false },
        ...Array.from({ length: lastPage }, (_, i) => ({ url: url(i + 1), label: String(i + 1), active: i + 1 === page })),
        { url: page < lastPage ? url(page + 1) : null, label: "Next &raquo;", active: false },
    ];
    return {
        current_page: page,
        data: items,
        first_page_url: url(1),
        from: total === 0 ? null : (page - 1) * perPage + 1,
        last_page: lastPage,
        last_page_url: url(lastPage),
        links,
        next_page_url: page < lastPage ? url(page + 1) : null,
        path: basePath,
        per_page: perPage,
        prev_page_url: page > 1 ? url(page - 1) : null,
        to: total === 0 ? null : (page - 1) * perPage + items.length,
        total,
    };
}

export async function index({ db, query }: ApiContext): Promise<ApiResult> {
    const where: string[] = [];
    const params: (string | number)[] = [];
    if (query.search) {
        where.push(`(name LIKE ? OR brand LIKE ? OR category LIKE ?)`);
        const like = `%${query.search}%`;
        params.push(like, like, like);
    }
    if (query.category) {
        where.push(`category = ?`);
        params.push(query.category);
    }
    const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const perPage = Math.max(1, Number(query.per_page) || 15);
    const page = Math.max(1, Number(query.page) || 1);
    const total = (await db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM products ${w}`, params))!.c;
    const rows = await db.all(`SELECT * FROM products ${w} ORDER BY id ASC LIMIT ? OFFSET ?`, [
        ...params,
        perPage,
        (page - 1) * perPage,
    ]);
    return json({
        message: "Products retrieved successfully",
        status: true,
        data: paginate(serMany("products", rows), total, page, perPage, "/api/products"),
    });
}

export async function store({ db, body }: ApiContext): Promise<ApiResult> {
    const v = await validate(db, body, {
        name: "required|string|max:255",
        category: "required|string|max:255",
        brand: "required|string|max:255",
        buying_unit: "required|string|max:50",
        buying_price: "required|numeric|min:0",
        selling_unit: "required|string|max:50",
        selling_price: "required|numeric|min:0",
        selling_unit_per_buying_unit: "nullable|numeric|min:1",
        image_url: IMAGE_RULE,
        description: "nullable|string|max:1000",
    });
    v.selling_unit_per_buying_unit = v.selling_unit_per_buying_unit ?? 1;
    const id = await insert(db, "products", toDbProduct(v));
    return json(
        { message: "Product created successfully", status: true, data: ser("products", await findOrFail(db, "products", id)) },
        201
    );
}

export async function show({ db, params }: ApiContext): Promise<ApiResult> {
    const row = await findOrFail(db, "products", params.id);
    return json({ message: "Product retrieved successfully", status: true, data: ser("products", row) });
}

export async function updateProduct({ db, params, body }: ApiContext): Promise<ApiResult> {
    await findOrFail(db, "products", params.id);
    const v = await validate(db, body, {
        name: "sometimes|string|max:255",
        category: "sometimes|string|max:255",
        brand: "sometimes|string|max:255",
        buying_unit: "sometimes|string|max:50",
        buying_price: "sometimes|numeric|min:0",
        selling_unit: "sometimes|string|max:50",
        selling_price: "sometimes|numeric|min:0",
        selling_unit_per_buying_unit: "nullable|numeric|min:1",
        image_url: IMAGE_RULE,
        description: "nullable|string|max:1000",
    });
    const fields = toDbProduct(v);
    if (Object.keys(fields).length) await update(db, "products", Number(params.id), fields);
    return json({
        message: "Product updated successfully",
        status: true,
        data: ser("products", await findOrFail(db, "products", params.id)),
    });
}

export async function deleteProductRows(db: Db, productId: number): Promise<void> {
    await db.run(`DELETE FROM inventory WHERE product_id = ?`, [productId]);
    await db.run(`DELETE FROM purchase_products WHERE product_id = ?`, [productId]);
    await db.run(`DELETE FROM sales_items WHERE product_id = ?`, [productId]);
    await db.run(`DELETE FROM products WHERE id = ?`, [productId]);
}

export async function destroy({ db, params }: ApiContext): Promise<ApiResult> {
    await findOrFail(db, "products", params.id);
    await db.transaction(() => deleteProductRows(db, Number(params.id)));
    return json({ message: "Product deleted successfully", status: true });
}
