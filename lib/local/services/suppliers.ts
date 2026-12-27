import type { Row } from "../db";
import { HttpError } from "../errors";
import { byIds, deductCash, findOrFail, getAccount, ids, insert, pick, update } from "../repo";
import { ser, serMany } from "../serialize";
import { ApiContext, ApiResult, json } from "../types";
import { dateOnly, fmtMoney, minorToNumber, toMinor } from "../util";
import { validate } from "../validate";

export async function store({ db, body }: ApiContext): Promise<ApiResult> {
    const v = await validate(db, body, {
        name: "required|string|max:255",
        category: "required|string|max:255",
        phone: "required|string|max:50|unique:suppliers,phone",
        email: "nullable|string|email|max:255|unique:suppliers,email",
        address: "nullable|string|max:500",
        dues: "nullable|numeric|min:0",
    });
    const id = await insert(db, "suppliers", {
        name: v.name,
        category: v.category,
        phone: v.phone,
        email: v.email ?? null,
        address: v.address ?? null,
        dues: v.dues != null ? toMinor(v.dues) : 0,
    });
    return json(
        { message: "Supplier added successfully", status: true, data: ser("suppliers", await findOrFail(db, "suppliers", id)) },
        201
    );
}

export async function index({ db }: ApiContext): Promise<ApiResult> {
    const rows = await db.all(`SELECT * FROM suppliers ORDER BY name COLLATE NOCASE ASC, id ASC`);
    return json({ message: "Suppliers retrieved successfully", status: true, data: serMany("suppliers", rows) });
}

export async function show({ db, params }: ApiContext): Promise<ApiResult> {
    const row = await findOrFail(db, "suppliers", params.id);
    return json({ message: "Supplier details retrieved successfully", status: true, data: ser("suppliers", row) });
}

export async function updateSupplier({ db, params, body }: ApiContext): Promise<ApiResult> {
    await findOrFail(db, "suppliers", params.id);
    const v = await validate(db, body, {
        name: "sometimes|string|max:255",
        category: "sometimes|string|max:255",
        phone: `sometimes|string|max:50|unique:suppliers,phone,${params.id}`,
        email: `sometimes|string|email|max:255|unique:suppliers,email,${params.id}`,
        address: "sometimes|string|max:500",
    });
    const fields = pick(v, ["name", "category", "phone", "email", "address"]);
    if (Object.keys(fields).length) await update(db, "suppliers", Number(params.id), fields);
    return json({
        message: "Supplier updated successfully",
        status: true,
        data: ser("suppliers", await findOrFail(db, "suppliers", params.id)),
    });
}

export async function destroy({ db, params }: ApiContext): Promise<ApiResult> {
    await findOrFail(db, "suppliers", params.id);
    const sid = Number(params.id);
    await db.transaction(async () => {
        await db.run(`DELETE FROM purchase_products WHERE purchase_id IN (SELECT id FROM purchases WHERE supplier_id = ?)`, [sid]);
        await db.run(`DELETE FROM purchases WHERE supplier_id = ?`, [sid]);
        await db.run(`DELETE FROM supplier_payments WHERE supplier_id = ?`, [sid]);
        await db.run(`DELETE FROM suppliers WHERE id = ?`, [sid]);
    });
    return json({ message: "Supplier deleted successfully", status: true });
}

export async function getSupplierDues({ db, params }: ApiContext): Promise<ApiResult> {
    const rows = await db.all(
        `SELECT id, created_at, total, due, payment_status FROM purchases
         WHERE supplier_id = ? AND payment_status = 'due' AND due > 0
         ORDER BY created_at ASC, id ASC`,
        [Number(params.id)]
    );
    const purchases = rows.map((p) => ({
        id: p.id,
        date: dateOnly(p.created_at),
        total: fmtMoney(p.total),
        due: fmtMoney(p.due),
        payment_status: p.payment_status,
    }));
    return json({
        message: "Supplier dues retrieved successfully",
        status: true,
        data: { total_due: minorToNumber(rows.reduce((s, p) => s + p.due, 0)), purchases },
    });
}

export async function getPaymentHistory({ db, params }: ApiContext): Promise<ApiResult> {
    const rows = await db.all(
        `SELECT * FROM supplier_payments WHERE supplier_id = ? ORDER BY payment_date DESC, created_at DESC, id DESC`,
        [Number(params.id)]
    );
    const users = await byIds(db, "users", ids(rows, "user_id"));
    const data = rows.map((p) => {
        let purchasesAffected: any[] = [];
        if (p.notes) {
            try {
                const parsed = JSON.parse(p.notes);
                if (parsed && Array.isArray(parsed.purchases_affected)) purchasesAffected = parsed.purchases_affected;
            } catch {
                /* plain-text note */
            }
        }
        const s = ser("supplier_payments", p)!;
        return {
            id: p.id,
            amount: s.amount,
            payment_date: s.payment_date,
            payment_method: p.payment_method ?? "cash",
            reference_number: p.reference_number,
            created_at: s.created_at,
            user_name: users.get(p.user_id)?.username ?? null,
            purchases_affected: purchasesAffected,
        };
    });
    return json({ message: "Payment history retrieved successfully", status: true, data });
}

export async function getSupplierPayments({ db, query }: ApiContext): Promise<ApiResult> {
    const rows = await listPayments(db, query);
    return json(rows);
}

export async function listPayments(db: ApiContext["db"], query: Record<string, string>) {
    const where: string[] = [];
    const params: (string | number)[] = [];
    if (query.supplier_id) {
        where.push("supplier_id = ?");
        params.push(Number(query.supplier_id));
    }
    if (query.from_date) {
        where.push("payment_date >= ?");
        params.push(query.from_date.slice(0, 10));
    }
    if (query.to_date) {
        where.push("payment_date <= ?");
        params.push(query.to_date.slice(0, 10));
    }
    const rows = await db.all(
        `SELECT * FROM supplier_payments ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY payment_date DESC, id DESC`,
        params
    );
    const suppliers = await byIds(db, "suppliers", ids(rows, "supplier_id"));
    const users = await byIds(db, "users", ids(rows, "user_id"));
    return rows.map((r) => ({
        ...ser("supplier_payments", r),
        supplier: ser("suppliers", suppliers.get(r.supplier_id)),
        user: ser("users", users.get(r.user_id)),
    }));
}

export async function makePayment({ db, params, body, user }: ApiContext): Promise<ApiResult> {
    const supplierId = Number(params.id);
    const v = await validate(db, body, {
        amount: "required|numeric|min:0.01",
        payment_date: "required|date",
        payment_method: "required|string|max:100",
        reference_number: "nullable|string|max:255",
    });
    const amount = toMinor(v.amount);

    return db.transaction(async (): Promise<ApiResult> => {
        const purchases = await db.all(
            `SELECT * FROM purchases WHERE supplier_id = ? AND payment_status = 'due' AND due > 0
             ORDER BY created_at ASC, id ASC`,
            [supplierId]
        );
        if (purchases.length === 0) {
            throw new HttpError(400, { message: "No pending dues found for this supplier", status: false });
        }

        if (v.payment_method === "cash") {
            const account = await getAccount(db);
            if (account.current_cash_balance < amount) {
                throw new HttpError(400, {
                    message: `Insufficient cash balance. Available: ৳${(account.current_cash_balance / 100).toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                    })}`,
                    status: false,
                    available_balance: fmtMoney(account.current_cash_balance),
                });
            }
        }

        let remaining = amount;
        const paidPurchases: any[] = [];
        for (const p of purchases) {
            if (remaining <= 0) break;
            if (remaining >= p.due) {
                await update(db, "purchases", p.id, { due: 0, payment_status: "paid" });
                paidPurchases.push({ purchase_id: p.id, amount_paid: minorToNumber(p.due), status: "fully_paid" });
                remaining -= p.due;
            } else {
                const newDue = p.due - remaining;
                await update(db, "purchases", p.id, { due: newDue });
                paidPurchases.push({
                    purchase_id: p.id,
                    amount_paid: minorToNumber(remaining),
                    status: "due",
                    remaining_due: minorToNumber(newDue),
                });
                remaining = 0;
            }
        }

        await insert(db, "supplier_payments", {
            supplier_id: supplierId,
            user_id: user!.id,
            amount,
            payment_method: v.payment_method,
            payment_date: String(v.payment_date).slice(0, 10),
            reference_number: v.reference_number ?? null,
            notes: JSON.stringify({ purchases_affected: paidPurchases }),
        });

        await db.run(`UPDATE suppliers SET dues = dues - ?, updated_at = datetime('now') WHERE id = ?`, [amount, supplierId]);
        if (v.payment_method === "cash") await deductCash(db, amount);

        return json({
            message: "Payment processed successfully",
            status: true,
            data: { total_paid: Number(v.amount), purchases_affected: paidPurchases },
        });
    });
}

