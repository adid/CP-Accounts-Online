import type { Db } from "./db";

/**
 * Final state of your 30 Laravel migrations, expressed as one SQLite schema.
 *
 *  - decimal(x,2) money columns  -> INTEGER minor units (paisa), e.g. 12.50 -> 1250
 *  - MySQL generated columns      -> plain columns, computed in the service layer
 *  - enum columns                 -> TEXT (validated in the service layer)
 *
 * To change the schema later, append a function to MIGRATIONS. Never edit an old one.
 */
export const MIGRATIONS: { version: number; sql: string }[] = [
    {
        version: 1,
        sql: `
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL UNIQUE,
  email TEXT UNIQUE,
  email_verified_at TEXT,
  password TEXT NOT NULL,
  role TEXT NOT NULL,
  bank_name TEXT,
  bank_account_number TEXT,
  bank_branch TEXT,
  remember_token TEXT,
  created_at TEXT,
  updated_at TEXT
);

CREATE TABLE suppliers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  address TEXT,
  dues INTEGER NOT NULL DEFAULT 0,
  created_at TEXT,
  updated_at TEXT
);

CREATE TABLE products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  brand TEXT NOT NULL,
  buying_unit TEXT NOT NULL,
  buying_price INTEGER NOT NULL,
  selling_unit TEXT,
  selling_price INTEGER NOT NULL,
  selling_unit_per_buying_unit INTEGER,
  image_url TEXT,
  description TEXT,
  created_at TEXT,
  updated_at TEXT
);

CREATE TABLE purchases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  supplier_id INTEGER NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  extras INTEGER NOT NULL DEFAULT 0,
  subtotal INTEGER NOT NULL,
  discount INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL DEFAULT 0,
  due INTEGER NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'due',
  created_at TEXT,
  updated_at TEXT
);

CREATE TABLE purchase_products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  purchase_id INTEGER NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity REAL NOT NULL,
  unit_price INTEGER NOT NULL,
  total INTEGER NOT NULL DEFAULT 0,
  created_at TEXT,
  updated_at TEXT
);

CREATE TABLE inventory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL UNIQUE REFERENCES products(id) ON DELETE CASCADE,
  current_stock REAL NOT NULL DEFAULT 0,
  min_level REAL,
  max_level REAL,
  last_updated TEXT,
  created_at TEXT,
  updated_at TEXT
);

CREATE TABLE daily_sales (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL UNIQUE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  total_sales INTEGER NOT NULL DEFAULT 0,
  opening_cash INTEGER NOT NULL DEFAULT 0,
  debit INTEGER NOT NULL DEFAULT 0,
  credit INTEGER NOT NULL DEFAULT 0,
  closing_cash INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TEXT,
  updated_at TEXT
);

CREATE TABLE sales_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  daily_sale_id INTEGER NOT NULL REFERENCES daily_sales(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity_sold INTEGER NOT NULL,
  price_per_unit INTEGER NOT NULL,
  revenue INTEGER NOT NULL,
  created_at TEXT,
  updated_at TEXT
);

CREATE TABLE sales_adjustments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  daily_sale_id INTEGER NOT NULL REFERENCES daily_sales(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  transaction_type TEXT NOT NULL DEFAULT 'out',
  description TEXT NOT NULL,
  amount INTEGER NOT NULL,
  created_at TEXT,
  updated_at TEXT
);

CREATE TABLE supplier_payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  supplier_id INTEGER NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'cash',
  payment_date TEXT NOT NULL,
  reference_number TEXT,
  notes TEXT,
  created_at TEXT,
  updated_at TEXT
);

CREATE TABLE transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'cash',
  title TEXT NOT NULL,
  amount INTEGER NOT NULL,
  transaction_date TEXT NOT NULL,
  reference_number TEXT,
  notes TEXT,
  created_at TEXT,
  updated_at TEXT
);

CREATE TABLE my_account (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_name TEXT NOT NULL,
  business_name TEXT,
  phone TEXT,
  email TEXT,
  address TEXT,
  current_cash_balance INTEGER NOT NULL DEFAULT 0,
  bank_balance INTEGER NOT NULL DEFAULT 0,
  bank_name TEXT,
  bank_account_number TEXT,
  bank_branch TEXT,
  additional_info TEXT,
  created_at TEXT,
  updated_at TEXT
);

CREATE INDEX idx_purchases_supplier ON purchases(supplier_id, payment_status);
CREATE INDEX idx_purchase_products_purchase ON purchase_products(purchase_id);
CREATE INDEX idx_sales_items_sale ON sales_items(daily_sale_id);
CREATE INDEX idx_sales_adj_sale ON sales_adjustments(daily_sale_id);
CREATE INDEX idx_supplier_payments_supplier ON supplier_payments(supplier_id);
CREATE INDEX idx_transactions_date ON transactions(transaction_date);
`,
    },
];

/** Columns holding money (INTEGER minor units in SQLite, decimal(…,2) in the old MySQL). */
export const MONEY_COLUMNS: Record<string, string[]> = {
    suppliers: ["dues"],
    products: ["buying_price", "selling_price"],
    purchases: ["extras", "subtotal", "discount", "total", "due"],
    purchase_products: ["unit_price", "total"],
    daily_sales: ["total_sales", "opening_cash", "debit", "credit", "closing_cash"],
    sales_items: ["price_per_unit", "revenue"],
    sales_adjustments: ["amount"],
    supplier_payments: ["amount"],
    transactions: ["amount"],
    my_account: ["current_cash_balance", "bank_balance"],
};

/** Insert order that satisfies foreign keys (also the order used by backups). */
export const TABLE_ORDER = [
    "users",
    "suppliers",
    "products",
    "purchases",
    "purchase_products",
    "inventory",
    "daily_sales",
    "sales_items",
    "sales_adjustments",
    "supplier_payments",
    "transactions",
    "my_account",
] as const;

export async function migrate(db: Db): Promise<void> {
    await db.exec(`CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY, value TEXT);`);
    const row = await db.get<{ value: string }>(`SELECT value FROM app_meta WHERE key = 'schema_version'`);
    const current = row ? Number(row.value) : 0;
    for (const m of MIGRATIONS) {
        if (m.version <= current) continue;
        await db.transaction(async () => {
            await db.exec(m.sql);
            await db.run(`INSERT OR REPLACE INTO app_meta (key, value) VALUES ('schema_version', ?)`, [
                String(m.version),
            ]);
        });
    }
}
