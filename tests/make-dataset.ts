import { writeFileSync } from "node:fs";
import { client, newDb } from "./helpers";
import { createBackup } from "../lib/local/backup";
(async () => {
  const db = await newDb(); const c = client(db);
  await c.setupOwner();
  const s = (await c.post("/supplier",{name:"Alpha Traders",category:"Food",phone:"0171",email:"a@x.com",address:"Dhaka"})).body.data.id;
  const p = (await c.post("/products",{name:"Cola",category:"Drinks",brand:"Co",buying_unit:"carton",buying_price:240,selling_unit:"bottle",selling_price:25.5,selling_unit_per_buying_unit:12})).body.data.id;
  await c.post("/purchase",{supplier_id:s,subtotal:1200,date:"2026-03-01",products:[{product_id:p,quantity:5,unit_price:240,total:1200}]});
  await c.post("/accounts/my-account/cash",{amount:3000,type:"add"});
  await c.post("/sales",{date:"2026-04-02",opening_cash:3000,closing_cash:3510,total_sales:510,debit:0,credit:0,sales_items:[{product_id:p,quantity_sold:20,price_per_unit:25.5,revenue:510}],adjustments:[{type:"expense",transaction_type:"out",description:"Tea",amount:0}]});
  writeFileSync("/tmp/dataset.json", JSON.stringify(await createBackup(db)));
})();
