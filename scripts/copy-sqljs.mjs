// DEV ONLY: copies sql.js into public/sqljs so `npm run dev` works in a desktop browser.
import { cpSync, mkdirSync } from "node:fs";
mkdirSync("public/sqljs", { recursive: true });
for (const f of ["sql-wasm.js", "sql-wasm.wasm"]) cpSync(`node_modules/sql.js/dist/${f}`, `public/sqljs/${f}`);
console.log("sql.js copied to public/sqljs");
