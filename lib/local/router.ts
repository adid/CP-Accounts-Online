import type { Db, Row } from "./db";
import { HttpError, ValidationError } from "./errors";
import { normalizeInput } from "./validate";
import { ApiContext, ApiResult, json } from "./types";
import * as auth from "./services/auth";
import * as profile from "./services/profile";
import * as products from "./services/products";
import * as suppliers from "./services/suppliers";
import * as purchases from "./services/purchases";
import * as inventory from "./services/inventory";
import * as sales from "./services/sales";
import * as accounts from "./services/accounts";

type Handler = (ctx: ApiContext) => Promise<ApiResult>;
interface Route {
    method: string;
    pattern: RegExp;
    keys: string[];
    handler: Handler;
    /** "public" = no login needed, otherwise the roles that may call it (empty = any logged-in user). */
    access: "public" | string[];
}

const routes: Route[] = [];

function add(method: string, path: string, handler: Handler, access: "public" | string[] = []) {
    const keys: string[] = [];
    const src = path.replace(/:([a-zA-Z]+)/g, (_, k) => {
        keys.push(k);
        return "([^/]+)";
    });
    routes.push({ method, pattern: new RegExp(`^${src}$`), keys, handler, access });
}

// ---- Auth -------------------------------------------------------------
add("GET", "/sanctum/csrf-cookie", async () => ({ status: 204, body: "" }), "public");
add("GET", "/auth/setup-status", auth.setupStatus, "public");
add("POST", "/auth/login", auth.login, "public");
add("POST", "/auth/register", auth.register, "public"); // service enforces: first user or Owner only
add("POST", "/auth/logout", auth.logout);
add("GET", "/auth/profile", auth.profile);

add("GET", "/users", auth.listUsers, ["Owner"]);

// ---- Products (Owner / Manager) --------------------------------------
const OM = ["Owner", "Manager"];
add("GET", "/products", products.index, OM);
add("POST", "/products", products.store, OM);
add("GET", "/products/:id", products.show, OM);
add("PUT", "/products/:id", products.updateProduct, OM);
add("DELETE", "/products/:id", products.destroy, OM);

// ---- Suppliers --------------------------------------------------------
add("GET", "/supplier", suppliers.index);
add("POST", "/supplier", suppliers.store);
add("GET", "/supplier/payments/all", suppliers.getSupplierPayments);
add("GET", "/supplier/:id", suppliers.show);
add("PUT", "/supplier/:id", suppliers.updateSupplier);
add("DELETE", "/supplier/:id", suppliers.destroy);
add("GET", "/supplier/:id/dues", suppliers.getSupplierDues);
add("GET", "/supplier/:id/payment-history", suppliers.getPaymentHistory);
add("POST", "/supplier/:id/pay", suppliers.makePayment);

// ---- Purchases --------------------------------------------------------
add("GET", "/purchase", purchases.index);
add("POST", "/purchase", purchases.store);
add("GET", "/purchase/:id", purchases.show);
add("PUT", "/purchase/:id", purchases.updatePurchase);
add("DELETE", "/purchase/:id", purchases.destroy);

// ---- Inventory --------------------------------------------------------
add("GET", "/inventory", inventory.index);
add("PUT", "/inventory/:productId", inventory.updateLevels);
add("DELETE", "/inventory/:productId", inventory.destroyInventory);

// ---- Sales ------------------------------------------------------------
add("GET", "/sales", sales.index);
add("POST", "/sales", sales.store);
add("GET", "/sales/monthly-summary", sales.monthlySummary);
add("GET", "/sales/:id", sales.show);
add("PUT", "/sales/:id", sales.updateSale);
add("DELETE", "/sales/:id", sales.destroy);

// ---- Accounts ---------------------------------------------------------
add("GET", "/accounts/my-account", accounts.getMyAccount);
add("PUT", "/accounts/my-account", accounts.updateMyAccount);
add("POST", "/accounts/my-account/cash", accounts.updateCashBalance);
add("GET", "/accounts/suppliers", accounts.getAllSuppliers);
add("GET", "/accounts/supplier-dues", accounts.getSupplierDues);
add("GET", "/accounts/supplier-payments", accounts.getSupplierPayments);
add("POST", "/accounts/supplier-payments", accounts.recordSupplierPayment);
add("DELETE", "/accounts/supplier-payments/:id", accounts.deleteSupplierPayment);
add("GET", "/accounts/bank-transactions", accounts.getBankTransactions);
add("POST", "/accounts/bank-transactions", accounts.recordBankTransaction);
add("DELETE", "/accounts/bank-transactions/:id", accounts.deleteBankTransaction);
add("GET", "/accounts/dashboard", accounts.getDashboardSummary);
add("GET", "/accounts/transactions", accounts.getAllTransactions);

// ---- Profile ----------------------------------------------------------
add("GET", "/profile", profile.getProfile);
add("PUT", "/profile", profile.updateProfile);
add("POST", "/profile/password", profile.updatePassword);
add("GET", "/profile/company", profile.getCompanyInfo);
add("PUT", "/profile/company", profile.updateCompanyInfo);

export interface LocalRequest {
    method: string;
    /** Path below the API root, e.g. "/products" – no host, no "/api" prefix, no query string. */
    path: string;
    query?: Record<string, string>;
    body?: any;
    token?: string | null;
}

export async function handleRequest(db: Db, req: LocalRequest): Promise<ApiResult> {
    const method = req.method.toUpperCase();
    const path = req.path.replace(/\/+$/, "") || "/";
    try {
        let matched: { route: Route; params: Record<string, string> } | null = null;
        let pathExists = false;
        for (const route of routes) {
            const m = route.pattern.exec(path);
            if (!m) continue;
            pathExists = true;
            if (route.method !== method) continue;
            const params: Record<string, string> = {};
            route.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])));
            matched = { route, params };
            break;
        }
        if (!matched) {
            return pathExists
                ? json({ message: "The method is not supported for this route." }, 405)
                : json({ message: `The route ${path.slice(1)} could not be found.` }, 404);
        }

        let user: Row | null = null;
        const uid = auth.userIdFromToken(req.token);
        if (uid !== null) user = (await db.get(`SELECT * FROM users WHERE id = ?`, [uid])) ?? null;

        if (matched.route.access !== "public") {
            if (!user) return json({ message: "Unauthenticated.", status: false }, 401);
            const roles = matched.route.access;
            if (roles.length && !roles.includes(user.role)) {
                return json({ message: "Access denied. Insufficient permissions.", status: false }, 403);
            }
        }

        const ctx: ApiContext = {
            db,
            user,
            params: matched.params,
            query: req.query ?? {},
            body: normalizeInput(req.body ?? {}),
        };
        return await matched.route.handler(ctx);
    } catch (e: any) {
        if (e instanceof ValidationError || e instanceof HttpError) return json(e.body, e.status);
        console.error("[local-api]", method, path, e);
        return json({ message: e?.message ?? "Server Error" }, 500);
    }
}

export { routes };
