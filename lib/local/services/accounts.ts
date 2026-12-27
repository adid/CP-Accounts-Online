import type { Db, Row } from "../db";
import { HttpError } from "../errors";
import { addCash, byIds, deductCash, findOrFail, getAccount, ids, insert, pick, update } from "../repo";
import { ser, serMany } from "../serialize";
import { ApiContext, ApiResult, json } from "../types";
import { dateOnly, fmtMoney, lastDayOfMonth, minorToNumber, toMinor, ucfirst } from "../util";
import { validate } from "../validate";
import { listPayments } from "./suppliers";

// ============ My Account ============

export async function getMyAccount({ db }: ApiContext): Promise<ApiResult> {
    return json(ser("my_account", await getAccount(db)));
}

export async function updateMyAccount({ db, body }: ApiContext): Promise<ApiResult> {
    await validate(db, body, {
        owner_name: "nullable|string|max:255",
        business_name: "nullable|string|max:255",
        phone: "nullable|string|max:255",
        email: "nullable|email|max:255",
        address: "nullable|string",
        bank_name: "nullable|string|max:255",
        bank_account_number: "nullable|string|max:255",
        bank_branch: "nullable|string|max:255",
        additional_info: "nullable|string",
    });
    await getAccount(db);
    const fields = pick(body ?? {}, [
        "owner_name",
        "business_name",
        "phone",
        "email",
        "address",
        "bank_name",
        "bank_account_number",
        "bank_branch",
        "additional_info",
    ]);
    if ("owner_name" in fields && fields.owner_name === null) delete fields.owner_name; // NOT NULL column
    if (Object.keys(fields).length) await update(db, "my_account", 1, fields);
    return json({ message: "Account updated successfully", data: ser("my_account", await getAccount(db)) });
}

export async function updateCashBalance({ db, body }: ApiContext): Promise<ApiResult> {
    const v = await validate(db, body, {
        amount: "required|numeric",
        type: "required|in:add,deduct",
        notes: "nullable|string",
    });
    await getAccount(db);
    try {
        await db.transaction(async () => {
            if (v.type === "add") await addCash(db, toMinor(v.amount));
            else await deductCash(db, toMinor(v.amount));
        });
    } catch (e: any) {
        return json({ message: e.message }, 400);
    }
    return json({ message: "Cash balance updated successfully", data: ser("my_account", await getAccount(db)) });
}

// ============ Supplier dues ============

export async function getSupplierDues({ db }: ApiContext): Promise<ApiResult> {
    const rows = await db.all(`SELECT * FROM suppliers WHERE dues > 0 ORDER BY dues DESC, id ASC`);
    return json(serMany("suppliers", rows));
}

export async function getAllSuppliers({ db }: ApiContext): Promise<ApiResult> {
    const rows = await db.all(`SELECT * FROM suppliers ORDER BY name COLLATE NOCASE ASC, id ASC`);
    return json(serMany("suppliers", rows));
}

// ============ Supplier payments ============

export async function recordSupplierPayment({ db, body, user }: ApiContext): Promise<ApiResult> {
    const v = await validate(db, body, {
        supplier_id: "required|exists:suppliers,id",
        amount: "required|numeric|min:0.01",
        payment_method: "required|in:cash,bank_transfer,check,mobile_banking,other",
        payment_date: "required|date",
        reference_number: "nullable|string|max:255",
        notes: "nullable|string",
    });
    const amount = toMinor(v.amount);
    try {
        return await db.transaction(async (): Promise<ApiResult> => {
            const supplier = await findOrFail(db, "suppliers", v.supplier_id);
            if (amount > supplier.dues) {
                throw new HttpError(400, {
                    message: "Payment amount exceeds supplier dues",
                    current_dues: fmtMoney(supplier.dues),
                });
            }
            if (v.payment_method === "cash") await deductCash(db, amount);

            const id = await insert(db, "supplier_payments", {
                supplier_id: supplier.id,
                user_id: user!.id,
                amount,
                payment_method: v.payment_method,
                payment_date: String(v.payment_date).slice(0, 10),
                reference_number: v.reference_number ?? null,
                notes: v.notes ?? null,
            });
            await update(db, "suppliers", supplier.id, { dues: supplier.dues - amount });

            const payment = await findOrFail(db, "supplier_payments", id);
            const fresh = await findOrFail(db, "suppliers", supplier.id);
            return json(
                {
                    message: "Payment recorded successfully",
                    data: { ...ser("supplier_payments", payment), supplier: ser("suppliers", fresh) },
                    remaining_dues: fmtMoney(fresh.dues),
                },
                201
            );
        });
    } catch (e: any) {
        if (e instanceof HttpError) throw e;
        return json({ message: "Failed to record payment: " + e.message }, 500);
    }
}

export async function getSupplierPayments({ db, query }: ApiContext): Promise<ApiResult> {
    return json(await listPayments(db, query));
}

export async function deleteSupplierPayment({ db, params }: ApiContext): Promise<ApiResult> {
    const payment = await findOrFail(db, "supplier_payments", params.id);
    try {
        await db.transaction(async () => {
            const supplier = await findOrFail(db, "suppliers", payment.supplier_id);
            await update(db, "suppliers", supplier.id, { dues: supplier.dues + payment.amount });
            if (payment.payment_method === "cash") await addCash(db, payment.amount);
            await db.run(`DELETE FROM supplier_payments WHERE id = ?`, [payment.id]);
        });
        return json({ message: "Payment deleted successfully" });
    } catch (e: any) {
        return json({ message: "Failed to delete payment: " + e.message }, 500);
    }
}

// ============ Bank / cash transactions ============

export async function recordBankTransaction({ db, body, user }: ApiContext): Promise<ApiResult> {
    const v = await validate(db, body, {
        type: "required|in:Debit,Credit,Withdraw",
        source: "required|in:cash,bank_account",
        title: "required|string|max:255",
        amount: "required|numeric|min:0.01",
        transaction_date: "required|date",
        reference_number: "nullable|string|max:255",
        notes: "nullable|string",
    });
    const amount = toMinor(v.amount);
    try {
        return await db.transaction(async (): Promise<ApiResult> => {
            const account = await getAccount(db);
            if (v.source === "cash") {
                if (v.type === "Debit") await addCash(db, amount);
                else await deductCash(db, amount);
            } else if (v.type === "Debit") {
                await update(db, "my_account", 1, { bank_balance: account.bank_balance + amount });
            } else {
                if (account.bank_balance < amount) throw new Error("Insufficient bank balance");
                await update(db, "my_account", 1, { bank_balance: account.bank_balance - amount });
            }
            const id = await insert(db, "transactions", {
                user_id: user!.id,
                type: v.type,
                source: v.source,
                title: v.title,
                amount,
                transaction_date: String(v.transaction_date).slice(0, 10),
                reference_number: v.reference_number ?? null,
                notes: v.notes ?? null,
            });
            const fresh = await getAccount(db);
            return json(
                {
                    message: "Transaction recorded successfully",
                    data: ser("transactions", await findOrFail(db, "transactions", id)),
                    current_cash_balance: fmtMoney(fresh.current_cash_balance),
                    bank_balance: fmtMoney(fresh.bank_balance),
                },
                201
            );
        });
    } catch (e: any) {
        return json({ message: "Failed to record transaction: " + e.message }, 500);
    }
}

export async function getBankTransactions({ db, query }: ApiContext): Promise<ApiResult> {
    const where: string[] = [];
    const params: string[] = [];
    if ("type" in query) {
        where.push("type = ?");
        params.push(query.type);
    }
    if ("from_date" in query) {
        where.push("transaction_date >= ?");
        params.push(query.from_date.slice(0, 10));
    }
    if ("to_date" in query) {
        where.push("transaction_date <= ?");
        params.push(query.to_date.slice(0, 10));
    }
    const rows = await db.all(
        `SELECT * FROM transactions ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY transaction_date DESC, id DESC`,
        params
    );
    const users = await byIds(db, "users", ids(rows, "user_id"));
    return json(rows.map((r) => ({ ...ser("transactions", r), user: ser("users", users.get(r.user_id)) })));
}

export async function deleteBankTransaction({ db, params }: ApiContext): Promise<ApiResult> {
    const tx = await findOrFail(db, "transactions", params.id);
    try {
        await db.transaction(async () => {
            const account = await getAccount(db);
            if (tx.source === "cash") {
                if (tx.type === "Debit") await deductCash(db, tx.amount);
                else await addCash(db, tx.amount);
            } else {
                const bank = tx.type === "Debit" ? account.bank_balance - tx.amount : account.bank_balance + tx.amount;
                await update(db, "my_account", 1, { bank_balance: bank });
            }
            await db.run(`DELETE FROM transactions WHERE id = ?`, [tx.id]);
        });
        return json({ message: "Transaction deleted successfully" });
    } catch (e: any) {
        return json({ message: "Failed to delete transaction: " + e.message }, 500);
    }
}

// ============ Dashboard / ledger ============

export async function getDashboardSummary({ db }: ApiContext): Promise<ApiResult> {
    const account = await getAccount(db);
    const totals = await db.get<{ s: number | null }>(`SELECT SUM(dues) AS s FROM suppliers`);
    const withDues = await db.all(`SELECT id, name, dues, phone FROM suppliers WHERE dues > 0 ORDER BY dues DESC, id ASC`);
    const payments = await db.all(`SELECT * FROM supplier_payments ORDER BY payment_date DESC, id DESC LIMIT 10`);
    const suppliers = await byIds(db, "suppliers", ids(payments, "supplier_id"));
    const txs = await db.all(`SELECT * FROM transactions ORDER BY transaction_date DESC, id DESC LIMIT 10`);

    return json({
        cash_balance: fmtMoney(account.current_cash_balance),
        bank_balance: fmtMoney(account.bank_balance),
        total_supplier_dues: minorToNumber(totals?.s ?? 0),
        suppliers_with_dues: withDues.length,
        suppliers_list: withDues.map((s) => ({ ...s, dues: fmtMoney(s.dues) })),
        recent_payments: payments.map((p) => ({
            ...ser("supplier_payments", p),
            supplier: ser("suppliers", suppliers.get(p.supplier_id)),
        })),
        recent_bank_transactions: serMany("transactions", txs),
    });
}

export async function getAllTransactions({ db, query }: ApiContext): Promise<ApiResult> {
    const month = query.month;
    const start = month ? `${month}-01` : null;
    const end = month ? lastDayOfMonth(month) : null;
    const range = (col: string) => (start && end ? { sql: ` AND ${col} BETWEEN ? AND ?`, p: [start, end] } : { sql: "", p: [] as string[] });

    // INBOUNDS
    let r = range("date");
    const salesRows = await db.all(`SELECT * FROM daily_sales WHERE 1=1${r.sql} ORDER BY date DESC`, r.p);
    const sales = salesRows.map((s) => ({
        id: "sale_" + s.id,
        type: "sales",
        category: "inbound",
        date: dateOnly(s.date),
        description: "Daily Sales",
        amount: minorToNumber(s.total_sales),
        reference: "Sale #" + s.id,
    }));

    const adjRange = start && end ? ` AND d.date BETWEEN ? AND ?` : "";
    const adjParams = start && end ? [start, end] : [];
    const adjQuery = (tt: "in" | "out") =>
        db.all(
            `SELECT a.*, d.date AS sale_date FROM sales_adjustments a
             LEFT JOIN daily_sales d ON d.id = a.daily_sale_id
             WHERE a.transaction_type = ?${adjRange}
             ORDER BY a.created_at DESC, a.id DESC`,
            [tt, ...adjParams]
        );
    const adjToEntry = (prefix: string, category: string) => (a: Row) => ({
        id: `${prefix}_${a.id}`,
        type: a.type,
        category,
        date: a.sale_date ? dateOnly(a.sale_date) : dateOnly(a.created_at),
        description: ucfirst(a.type) + (a.description ? ": " + a.description : ""),
        amount: minorToNumber(a.amount),
        reference: "Adjustment #" + a.id,
    });
    const credits = (await adjQuery("in")).map(adjToEntry("credit", "inbound"));

    r = range("transaction_date");
    const debitTx = await db.all(
        `SELECT * FROM transactions WHERE type = 'Debit'${r.sql} ORDER BY transaction_date DESC, id DESC`,
        r.p
    );
    const withdrawals = debitTx.map((t) => ({
        id: "withdrawal_" + t.id,
        type: "transaction_debit",
        category: "inbound",
        date: dateOnly(t.transaction_date),
        description: "Debit from " + ucfirst(String(t.source).replace(/_/g, " ")),
        amount: minorToNumber(t.amount),
        reference: t.reference_number ?? "TX #" + t.id,
    }));

    // OUTBOUNDS
    r = range("payment_date");
    const payRows = await db.all(
        `SELECT * FROM supplier_payments WHERE 1=1${r.sql} ORDER BY payment_date DESC, id DESC`,
        r.p
    );
    const suppliers = await byIds(db, "suppliers", ids(payRows, "supplier_id"));
    const payments = payRows.map((p) => ({
        id: "payment_" + p.id,
        type: "supplier_payment",
        category: "outbound",
        date: dateOnly(p.payment_date),
        description: "Payment to " + (suppliers.get(p.supplier_id)?.name ?? "Unknown Supplier"),
        amount: minorToNumber(p.amount),
        reference: p.reference_number ?? "Payment #" + p.id,
        payment_method: p.payment_method,
    }));

    const debits = (await adjQuery("out")).map(adjToEntry("debit", "outbound"));

    r = range("transaction_date");
    const outTx = await db.all(
        `SELECT * FROM transactions WHERE type IN ('Credit','Withdraw')${r.sql} ORDER BY transaction_date DESC, id DESC`,
        r.p
    );
    const deposits = outTx.map((t) => ({
        id: "deposit_" + t.id,
        type: "transaction_" + String(t.type).toLowerCase(),
        category: "outbound",
        date: dateOnly(t.transaction_date),
        description: t.type + " to " + ucfirst(String(t.source).replace(/_/g, " ")),
        amount: minorToNumber(t.amount),
        reference: t.reference_number ?? "TX #" + t.id,
    }));

    const sum = (list: { amount: number }[]) => Math.round(list.reduce((s, x) => s + x.amount * 100, 0)) / 100;
    const totalInbound = Math.round((sum(sales) + sum(credits) + sum(withdrawals)) * 100) / 100;
    const totalOutbound = Math.round((sum(payments) + sum(debits) + sum(deposits)) * 100) / 100;

    return json({
        inbounds: { sales, credits, bank_withdrawals: withdrawals, total: totalInbound },
        outbounds: { supplier_payments: payments, debits, bank_deposits: deposits, total: totalOutbound },
        summary: {
            total_inbound: totalInbound,
            total_outbound: totalOutbound,
            net_flow: Math.round((totalInbound - totalOutbound) * 100) / 100,
        },
    });
}

export type { Db };
