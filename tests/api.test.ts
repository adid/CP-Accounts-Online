import test from "node:test";
import assert from "node:assert/strict";
import { client, newDb } from "./helpers";
import { createBackup, restoreBackup } from "../lib/local/backup";

async function seedBasics(c: ReturnType<typeof client>) {
    await c.setupOwner();
    const sup = await c.post("/supplier", { name: "Alpha Traders", category: "Food", phone: "0171", email: "a@x.com", address: "Dhaka" });
    assert.equal(sup.status, 201);
    const prod = await c.post("/products", {
        name: "Cola",
        category: "Drinks",
        brand: "Co",
        buying_unit: "carton",
        buying_price: 240,
        selling_unit: "bottle",
        selling_price: 25.5,
        selling_unit_per_buying_unit: 12,
    });
    assert.equal(prod.status, 201);
    return { supplierId: sup.body.data.id as number, productId: prod.body.data.id as number };
}

test("auth: first-run setup, login, roles", async () => {
    const db = await newDb();
    const c = client(db);

    assert.equal((await c.get("/auth/setup-status")).body.needs_setup, true);
    const { register, login } = await c.setupOwner();
    assert.equal(register.status, 201);
    assert.equal(register.body.user.role, "Owner");
    assert.equal(register.body.user.password, undefined, "password hash must never be returned");
    assert.equal(login.status, 200);
    assert.ok(login.body.token);
    assert.equal((await c.get("/auth/setup-status")).body.needs_setup, false);

    // unauthenticated + wrong password
    const anon = client(db);
    assert.equal((await anon.get("/products")).status, 401);
    assert.equal((await anon.post("/auth/login", { username: "owner", password: "wrongpass1" })).status, 401);
    // login by phone works as the login screen promises ("Username or Phone")
    assert.equal((await anon.post("/auth/login", { username: "01700000000", password: "secret123" })).status, 200);
    // registering a second user without being the Owner is refused
    assert.equal((await anon.post("/auth/register", { username: "x", phone: "1", password: "password1", password_confirmation: "password1", role: "Owner" })).status, 403);

    // Owner adds an Employee; Employee cannot use /products
    const emp = await c.post("/auth/register", { username: "emp", phone: "0199", password: "password1", password_confirmation: "password1", role: "Employee" });
    assert.equal(emp.status, 201);
    const e = client(db);
    const el = await e.post("/auth/login", { username: "emp", password: "password1" });
    e.setToken(el.body.token);
    assert.equal((await e.get("/products")).status, 403);
    assert.equal((await e.get("/supplier")).status, 200);

    // validation shape (422 with errors map)
    const bad = await c.post("/auth/register", { username: "owner", phone: "01700000000", password: "short", password_confirmation: "nope", role: "Boss" });
    assert.equal(bad.status, 422);
    assert.ok(bad.body.errors.username && bad.body.errors.password && bad.body.errors.role);
});

test("products: CRUD, search, pagination, decimal strings", async () => {
    const db = await newDb();
    const c = client(db);
    const { productId } = await seedBasics(c);

    for (let i = 0; i < 20; i++) {
        await c.post("/products", { name: `Item ${i}`, category: i % 2 ? "A" : "B", brand: "Z", buying_unit: "box", buying_price: 10, selling_unit: "pc", selling_price: 12 });
    }
    const page1 = await c.get("/products");
    assert.equal(page1.body.data.data.length, 15);
    assert.equal(page1.body.data.total, 21);
    assert.equal(page1.body.data.last_page, 2);
    const page2 = await c.get("/products", { page: "2" });
    assert.equal(page2.body.data.data.length, 6);
    assert.equal((await c.get("/products", { search: "cola" })).body.data.total, 1);
    assert.equal((await c.get("/products", { category: "A" })).body.data.total, 10);

    const one = await c.get(`/products/${productId}`);
    assert.equal(one.body.data.buying_price, "240.00");
    assert.equal(one.body.data.selling_price, "25.50");
    assert.equal(one.body.data.selling_unit_per_buying_unit, 12);

    const up = await c.put(`/products/${productId}`, { selling_price: 30 });
    assert.equal(up.body.data.selling_price, "30.00");
    assert.equal(up.body.data.name, "Cola");

    assert.equal((await c.del(`/products/${productId}`)).status, 200);
    assert.equal((await c.get(`/products/${productId}`)).status, 404);
});

test("purchase -> stock + supplier dues; FIFO supplier payment with cash", async () => {
    const db = await newDb();
    const c = client(db);
    const { supplierId, productId } = await seedBasics(c);

    // Purchase 1: 5 cartons @240 = 1200, extras 50, discount 30 -> total 1220
    const p1 = await c.post("/purchase", {
        supplier_id: supplierId,
        extras: 50,
        discount: 30,
        subtotal: 1250,
        date: "2026-03-01",
        products: [{ product_id: productId, quantity: 5, unit_price: 240, total: 1200 }],
    });
    assert.equal(p1.status, 201, JSON.stringify(p1.body));
    assert.equal(p1.body.data.total, "1220.00");
    assert.equal(p1.body.data.due, "1220.00");
    assert.equal(p1.body.data.payment_status, "due");
    assert.equal(p1.body.data.supplier.name, "Alpha Traders");
    assert.equal(p1.body.data.user.username, "owner");
    assert.equal(p1.body.data.purchase_products[0].product.name, "Cola");
    assert.equal(p1.body.data.created_at, "2026-03-01T00:00:00.000000Z");

    // Purchase 2: 2 cartons = 480
    const p2 = await c.post("/purchase", {
        supplier_id: supplierId,
        subtotal: 480,
        date: "2026-03-05",
        products: [{ product_id: productId, quantity: 2, unit_price: 240, total: 480 }],
    });
    assert.equal(p2.status, 201);

    const inv = (await c.get("/inventory")).body.data;
    assert.equal(inv.length, 1);
    assert.equal(inv[0].current_stock, 84); // 7 cartons * 12
    assert.equal(inv[0].min_level, 1);
    assert.equal(inv[0].unit, "bottle");
    assert.equal(inv[0].purchase_price, "240.00");

    assert.equal((await c.get(`/supplier/${supplierId}`)).body.data.dues, "1700.00");
    const dues = (await c.get(`/supplier/${supplierId}/dues`)).body.data;
    assert.equal(dues.total_due, 1700);
    assert.equal(dues.purchases[0].date, "2026-03-01"); // FIFO order

    // Cash payment but no cash in hand yet -> refused, nothing changes
    const refused = await c.post(`/supplier/${supplierId}/pay`, { amount: 1500, payment_date: "2026-03-10", payment_method: "cash" });
    assert.equal(refused.status, 400);
    assert.match(refused.body.message, /Insufficient cash balance/);
    assert.equal((await c.get(`/supplier/${supplierId}`)).body.data.dues, "1700.00");

    // Put cash in the drawer, then pay 1500 -> clears purchase 1 (1220) and 280 of purchase 2
    assert.equal((await c.post("/accounts/my-account/cash", { amount: 2000, type: "add" })).status, 200);
    const paid = await c.post(`/supplier/${supplierId}/pay`, { amount: 1500, payment_date: "2026-03-10", payment_method: "cash", reference_number: "R1" });
    assert.equal(paid.status, 200, JSON.stringify(paid.body));
    assert.equal(paid.body.data.purchases_affected.length, 2);
    assert.equal(paid.body.data.purchases_affected[0].status, "fully_paid");
    assert.equal(paid.body.data.purchases_affected[1].remaining_due, 200);

    const list = (await c.get("/purchase")).body.data;
    assert.equal(list[0].id, p2.body.data.id, "newest purchase first");
    const byId = Object.fromEntries(list.map((p: any) => [p.id, p]));
    assert.equal(byId[p1.body.data.id].payment_status, "paid");
    assert.equal(byId[p1.body.data.id].due, "0.00");
    assert.equal(byId[p2.body.data.id].due, "200.00");

    assert.equal((await c.get(`/supplier/${supplierId}`)).body.data.dues, "200.00");
    assert.equal((await c.get("/accounts/my-account")).body.current_cash_balance, "500.00");

    const hist = (await c.get(`/supplier/${supplierId}/payment-history`)).body.data;
    assert.equal(hist.length, 1);
    assert.equal(hist[0].user_name, "owner");
    assert.equal(hist[0].amount, "1500.00");
    assert.equal(hist[0].purchases_affected.length, 2);

    // Deleting that payment via the accounts route restores dues + cash
    const payId = hist[0].id;
    assert.equal((await c.del(`/accounts/supplier-payments/${payId}`)).status, 200);
    assert.equal((await c.get(`/supplier/${supplierId}`)).body.data.dues, "1700.00");
    assert.equal((await c.get("/accounts/my-account")).body.current_cash_balance, "2000.00");

    // Non-cash payment through accounts route: cannot exceed dues
    const over = await c.post("/accounts/supplier-payments", { supplier_id: supplierId, amount: 5000, payment_method: "bank_transfer", payment_date: "2026-03-11" });
    assert.equal(over.status, 400);
    const ok = await c.post("/accounts/supplier-payments", { supplier_id: supplierId, amount: 700, payment_method: "bank_transfer", payment_date: "2026-03-11" });
    assert.equal(ok.status, 201);
    assert.equal(ok.body.remaining_dues, "1000.00");
    assert.equal((await c.get("/accounts/my-account")).body.current_cash_balance, "2000.00", "bank transfer must not touch cash");
});

test("a failing purchase rolls back everything", async () => {
    const db = await newDb();
    const c = client(db);
    const { supplierId, productId } = await seedBasics(c);
    const bad = await c.post("/purchase", {
        supplier_id: supplierId,
        subtotal: 10,
        products: [{ product_id: 99999, quantity: 1, unit_price: 10, total: 10 }],
    });
    assert.equal(bad.status, 422);
    assert.equal((await c.get("/purchase")).body.data.length, 0);
    assert.equal((await c.get(`/supplier/${supplierId}`)).body.data.dues, "0.00");
    void productId;
});

test("daily sales: create, update, delete keep stock + cash consistent", async () => {
    const db = await newDb();
    const c = client(db);
    const { supplierId, productId } = await seedBasics(c);
    await c.post("/purchase", { supplier_id: supplierId, subtotal: 480, products: [{ product_id: productId, quantity: 2, unit_price: 240, total: 480 }] });
    // stock = 24

    const create = await c.post("/sales", {
        date: "2026-04-02T00:00:00.000Z",
        opening_cash: 1000,
        closing_cash: 1700,
        total_sales: 510,
        debit: 100,
        credit: 290,
        sales_items: [{ product_id: productId, quantity_sold: 20, price_per_unit: 25.5, revenue: 510 }],
        adjustments: [
            { type: "expense", transaction_type: "out", description: "Tea", amount: 100 },
            { type: "due_bill", transaction_type: "in", description: "Old due", amount: 290 },
        ],
        notes: "busy day",
    });
    assert.equal(create.status, 201, JSON.stringify(create.body));
    assert.equal(create.body.cash_balance, "1700.00");
    assert.equal(create.body.data.date, "2026-04-02T00:00:00.000000Z");
    assert.equal(create.body.data.sales_items[0].revenue, "510.00");
    assert.equal(create.body.data.sales_items[0].product.name, "Cola");
    assert.equal(create.body.data.adjustments.length, 2);
    assert.equal((await c.get("/inventory")).body.data[0].current_stock, 4);

    // same date again -> unique validation
    const dup = await c.post("/sales", { date: "2026-04-02", opening_cash: 0, closing_cash: 0, total_sales: 0, debit: 0, credit: 0, sales_items: [] });
    assert.equal(dup.status, 422);
    assert.ok(dup.body.errors.date);

    // invalid transaction_type for the adjustment type
    const badAdj = await c.post("/sales", { date: "2026-04-03", opening_cash: 0, closing_cash: 0, total_sales: 0, debit: 0, credit: 0, adjustments: [{ type: "expense", transaction_type: "in", description: "x", amount: 1 }] });
    assert.equal(badAdj.status, 422);

    const id = create.body.data.id;
    // Update: sell 10 instead of 20 -> stock back to 14; closing = 1000 + 255 + 290 - 100 = 1445
    const upd = await c.put(`/sales/${id}`, {
        date: "2026-04-02",
        opening_cash: 1000,
        debit: 100,
        credit: 290,
        sales_items: [{ product_id: productId, quantity_sold: 10, price_per_unit: 25.5 }],
        adjustments: [{ type: "expense", transaction_type: "out", description: "Tea", amount: 100 }],
    });
    assert.equal(upd.status, 200, JSON.stringify(upd.body));
    assert.equal(upd.body.data.total_sales, "255.00");
    assert.equal(upd.body.data.closing_cash, "1445.00");
    assert.equal((await c.get("/inventory")).body.data[0].current_stock, 14);
    assert.equal((await c.get("/accounts/my-account")).body.current_cash_balance, "1445.00");

    const show = await c.get(`/sales/${id}`);
    assert.equal(show.body.sales_items.length, 1);
    assert.equal(show.body.adjustments.length, 1);

    const idx = await c.get("/sales", { month: "2026-04" });
    assert.equal(idx.body.length, 1);
    assert.equal((await c.get("/sales", { start_date: "2026-05-01", end_date: "2026-05-31" })).body.length, 0);

    const ms = await c.get("/sales/monthly-summary", { month: "2026-04" });
    assert.equal(ms.body.total_sales, 255);
    assert.equal(ms.body.days_recorded, 1);
    assert.equal(ms.body.opening_balance, "1000.00");
    assert.equal((await c.get("/sales/monthly-summary")).status, 400);

    // Delete restores stock
    assert.equal((await c.del(`/sales/${id}`)).status, 200);
    assert.equal((await c.get("/inventory")).body.data[0].current_stock, 24);
    assert.equal((await c.get("/sales")).body.length, 0);
});

test("accounts: cash/bank transactions, dashboard and ledger", async () => {
    const db = await newDb();
    const c = client(db);
    const { supplierId, productId } = await seedBasics(c);
    await c.post("/purchase", { supplier_id: supplierId, subtotal: 480, products: [{ product_id: productId, quantity: 2, unit_price: 240, total: 480 }] });

    // Debit = money in, Credit/Withdraw = money out (as in the Laravel code)
    const d1 = await c.post("/accounts/bank-transactions", { type: "Debit", source: "cash", title: "Owner top-up", amount: 5000, transaction_date: "2026-05-02" });
    assert.equal(d1.status, 201);
    assert.equal(d1.body.current_cash_balance, "5000.00");
    const d2 = await c.post("/accounts/bank-transactions", { type: "Debit", source: "bank_account", title: "Deposit", amount: 3000, transaction_date: "2026-05-03" });
    assert.equal(d2.body.bank_balance, "3000.00");
    const w1 = await c.post("/accounts/bank-transactions", { type: "Withdraw", source: "bank_account", title: "ATM", amount: 1000, transaction_date: "2026-05-04" });
    assert.equal(w1.body.bank_balance, "2000.00");
    const tooMuch = await c.post("/accounts/bank-transactions", { type: "Withdraw", source: "bank_account", title: "Too much", amount: 9999, transaction_date: "2026-05-04" });
    assert.equal(tooMuch.status, 500);
    assert.match(tooMuch.body.message, /Insufficient bank balance/);
    assert.equal((await c.get("/accounts/my-account")).body.bank_balance, "2000.00");

    const dash = (await c.get("/accounts/dashboard")).body;
    assert.equal(dash.cash_balance, "5000.00");
    assert.equal(dash.bank_balance, "2000.00");
    assert.equal(dash.total_supplier_dues, 480);
    assert.equal(dash.suppliers_with_dues, 1);
    assert.equal(dash.suppliers_list[0].dues, "480.00");
    assert.equal(dash.recent_bank_transactions.length, 3);

    const ledger = (await c.get("/accounts/transactions", { month: "2026-05" })).body;
    assert.equal(ledger.inbounds.bank_withdrawals.length, 2); // both Debits
    assert.equal(ledger.outbounds.bank_deposits.length, 1); // the Withdraw
    assert.equal(ledger.summary.total_inbound, 8000);
    assert.equal(ledger.summary.total_outbound, 1000);
    assert.equal(ledger.summary.net_flow, 7000);
    assert.equal((await c.get("/accounts/transactions", { month: "2026-06" })).body.summary.total_inbound, 0);

    // Reverse a transaction
    assert.equal((await c.del(`/accounts/bank-transactions/${d1.body.data.id}`)).status, 200);
    assert.equal((await c.get("/accounts/my-account")).body.current_cash_balance, "0.00");

    const txs = (await c.get("/accounts/bank-transactions", { type: "Debit" })).body;
    assert.equal(txs.length, 1);
    assert.equal(txs[0].user.username, "owner");

    // cash can never go negative
    assert.equal((await c.post("/accounts/my-account/cash", { amount: 1, type: "deduct" })).status, 400);
});

test("profile + company info (Owner only)", async () => {
    const db = await newDb();
    const c = client(db);
    await c.setupOwner();
    const p = await c.get("/profile");
    assert.equal(p.body.can_edit_company, true);
    assert.equal((await c.put("/profile", { email: "o@x.com", bank_name: "DBBL" })).body.user.email, "o@x.com");
    assert.equal((await c.post("/profile/password", { current_password: "bad", new_password: "newpass123", new_password_confirmation: "newpass123" })).status, 400);
    assert.equal((await c.post("/profile/password", { current_password: "secret123", new_password: "newpass123", new_password_confirmation: "newpass123" })).status, 200);
    assert.equal((await client(db).post("/auth/login", { username: "owner", password: "newpass123" })).status, 200);
    const up = await c.put("/profile/company", { business_name: "CP Five Star", address: "Dhaka" });
    assert.equal(up.body.data.business_name, "CP Five Star");
    assert.equal((await c.get("/profile/company")).body.business_name, "CP Five Star");
});

test("backup round-trip restores identical data", async () => {
    const db = await newDb();
    const c = client(db);
    const { supplierId, productId } = await seedBasics(c);
    await c.post("/purchase", { supplier_id: supplierId, subtotal: 480, products: [{ product_id: productId, quantity: 2, unit_price: 240, total: 480 }] });
    await c.post("/accounts/my-account/cash", { amount: 1234.56, type: "add" });
    await c.post("/sales", { date: "2026-04-02", opening_cash: 0, closing_cash: 100, total_sales: 25.5, debit: 0, credit: 0, sales_items: [{ product_id: productId, quantity_sold: 1, price_per_unit: 25.5, revenue: 25.5 }] });

    const backup = JSON.parse(JSON.stringify(await createBackup(db)));
    const snapshot = async (cl: ReturnType<typeof client>) => ({
        inv: (await cl.get("/inventory")).body,
        sup: (await cl.get("/supplier")).body,
        pur: (await cl.get("/purchase")).body,
        sales: (await cl.get("/sales")).body,
        acc: (await cl.get("/accounts/my-account")).body,
    });
    const before = await snapshot(c);

    const db2 = await newDb();
    const counts = await restoreBackup(db2, backup);
    assert.equal(counts.users, 1);
    const c2 = client(db2);
    const l = await c2.post("/auth/login", { username: "owner", password: "secret123" });
    assert.equal(l.status, 200, "users + password hashes survive a restore");
    c2.setToken(l.body.token);
    assert.deepEqual(await snapshot(c2), before);

    // restoring over an existing db replaces it completely
    await c.post("/products", { name: "Extra", category: "X", brand: "Y", buying_unit: "u", buying_price: 1, selling_unit: "u", selling_price: 2 });
    await restoreBackup(db, backup);
    assert.deepEqual(await snapshot(c), before);

    // garbage is rejected before anything is deleted
    await assert.rejects(() => restoreBackup(db, { hello: "world" } as any), /not a CP Accounts backup/);
    assert.deepEqual(await snapshot(c), before);
});

test("import of rows exported from the old Laravel/MySQL database", async () => {
    const db = await newDb();
    const laravel = {
        app: "cp-accounts",
        format: 1,
        source: "laravel",
        exported_at: "2026-01-28 10:00:00",
        tables: {
            users: [{ id: 1, username: "owner", phone: "0123", email: "o@x.com", email_verified_at: null, password: "$2y$10$abcdefghijklmnopqrstuuABCDEFGHIJKLMNOPQRSTUVWXYZ01234", role: "Owner", bank_name: null, bank_account_number: null, bank_branch: null, remember_token: null, created_at: "2025-11-01 10:00:00", updated_at: "2025-11-01 10:00:00" }],
            suppliers: [{ id: 1, name: "S", category: "C", phone: "1", email: "s@x.com", address: "A", dues: "1234.50", created_at: "2025-11-01 10:00:00", updated_at: "2025-11-01 10:00:00" }],
            products: [{ id: 1, name: "P", category: "C", brand: "B", buying_unit: "box", buying_price: "99.99", selling_unit: "pc", selling_price: "12.00", selling_unit_per_buying_unit: 10, image_url: null, description: null, created_at: "2025-11-01 10:00:00", updated_at: "2025-11-01 10:00:00" }],
            purchases: [{ id: 1, supplier_id: 1, user_id: 1, extras: "0.00", subtotal: "999.90", discount: "0.00", total: "999.90", due: "999.90", payment_status: "due", created_at: "2025-12-01 09:00:00", updated_at: "2025-12-01 09:00:00" }],
            purchase_products: [{ id: 1, purchase_id: 1, product_id: 1, quantity: "10.00", unit_price: "99.99", total: "999.90", created_at: "2025-12-01 09:00:00", updated_at: "2025-12-01 09:00:00" }],
            inventory: [{ id: 1, product_id: 1, current_stock: 100, min_level: 1, max_level: null, last_updated: "2025-12-01 09:00:00", created_at: "2025-12-01 09:00:00", updated_at: "2025-12-01 09:00:00" }],
            daily_sales: [{ id: 1, date: "2026-01-10", user_id: 1, total_sales: "120.00", opening_cash: "500.00", debit: "0.00", credit: "0.00", closing_cash: "620.00", notes: null, created_at: "2026-01-10 18:00:00", updated_at: "2026-01-10 18:00:00" }],
            sales_items: [],
            sales_adjustments: [],
            supplier_payments: [{ id: 1, supplier_id: 1, user_id: 1, amount: "100.00", payment_method: "cash", payment_date: "2026-01-11", reference_number: null, notes: null, created_at: "2026-01-11 10:00:00", updated_at: "2026-01-11 10:00:00" }],
            transactions: [{ id: 1, user_id: 1, type: "Debit", source: "cash", title: "Top-up", amount: "50.25", transaction_date: "2026-01-12", reference_number: null, notes: null, created_at: "2026-01-12 10:00:00", updated_at: "2026-01-12 10:00:00" }],
            my_account: [{ id: 1, owner_name: "Me", business_name: "CP", phone: null, email: null, address: null, current_cash_balance: "620.00", bank_balance: "75.10", bank_name: null, bank_account_number: null, bank_branch: null, additional_info: null, created_at: "2025-11-23 10:00:00", updated_at: "2026-01-12 10:00:00" }],
            // tables that exist only in MySQL must simply be ignored
            personal_access_tokens: [{ id: 1 }],
        },
    };
    await restoreBackup(db, laravel as any);
    const c = client(db);
    // old bcrypt "$2y$" hashes are accepted by bcryptjs, but this fake hash is invalid -> login must fail cleanly
    assert.equal((await c.post("/auth/login", { username: "owner", password: "password" })).status, 401);
    c.setToken("local-1");
    assert.equal((await c.get("/supplier/1")).body.data.dues, "1234.50");
    assert.equal((await c.get("/products/1")).body.data.buying_price, "99.99");
    assert.equal((await c.get("/purchase")).body.data[0].purchase_products[0].total, "999.90");
    assert.equal((await c.get("/accounts/my-account")).body.bank_balance, "75.10");
    assert.equal((await c.get("/accounts/bank-transactions")).body[0].amount, "50.25");
    assert.equal((await c.get("/sales/1")).body.closing_cash, "620.00");
    // new rows continue after the imported ids
    const created = await c.post("/supplier", { name: "New", category: "C", phone: "2" });
    assert.equal(created.body.data.id, 2);
});

test("money never drifts (cents arithmetic)", async () => {
    const db = await newDb();
    const c = client(db);
    const { supplierId, productId } = await seedBasics(c);
    // 0.1 + 0.2 style traps
    for (let i = 0; i < 10; i++) {
        await c.post("/purchase", { supplier_id: supplierId, subtotal: 0.1, products: [{ product_id: productId, quantity: 1, unit_price: 0.1, total: 0.1 }] });
    }
    assert.equal((await c.get(`/supplier/${supplierId}`)).body.data.dues, "1.00");
});

test("product photos: stored as data URL, listed, kept out of nested responses, included in backups", async () => {
    const db = await newDb();
    const c = client(db);
    const { supplierId } = await seedBasics(c);
    const photo = "data:image/jpeg;base64," + "A".repeat(60_000);
    const p = await c.post("/products", { name: "Pic", category: "X", brand: "Y", buying_unit: "box", buying_price: 10, selling_unit: "pc", selling_price: 12, selling_unit_per_buying_unit: 2, image_url: photo });
    assert.equal(p.status, 201, JSON.stringify(p.body.errors ?? p.body));
    const id = p.body.data.id;
    assert.equal((await c.get("/products", { search: "Pic" })).body.data.data[0].image_url, photo);

    await c.post("/purchase", { supplier_id: supplierId, subtotal: 10, products: [{ product_id: id, quantity: 1, unit_price: 10, total: 10 }] });
    const purchase = (await c.get("/purchase")).body.data[0];
    assert.equal(purchase.purchase_products[0].product.name, "Pic");
    assert.equal("image_url" in purchase.purchase_products[0].product, false, "photo must not bloat nested product objects");

    const tooBig = await c.put(`/products/${id}`, { image_url: "data:image/jpeg;base64," + "A".repeat(450_000) });
    assert.equal(tooBig.status, 422);
    assert.equal((await c.put(`/products/${id}`, { image_url: "" })).body.data.image_url, null);
    await c.put(`/products/${id}`, { image_url: photo });

    const backup = JSON.parse(JSON.stringify(await createBackup(db)));
    const db2 = await newDb();
    await restoreBackup(db2, backup);
    const c2 = client(db2);
    c2.setToken("local-1");
    assert.equal((await c2.get(`/products/${id}`)).body.data.image_url, photo);
});
