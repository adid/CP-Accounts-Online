import test from "node:test";
import assert from "node:assert/strict";
import { newDb } from "./helpers";
import { Mutex } from "../lib/local/db";
import { insert } from "../lib/local/repo";

test("transaction rolls back every statement when something throws midway", async () => {
    const db = await newDb();
    await assert.rejects(() =>
        db.transaction(async () => {
            await insert(db, "suppliers", { name: "A", category: "c", phone: "1", dues: 0 });
            await insert(db, "suppliers", { name: "B", category: "c", phone: "2", dues: 0 });
            throw new Error("boom");
        })
    );
    const n = await db.get<{ c: number }>("SELECT COUNT(*) AS c FROM suppliers");
    assert.equal(n!.c, 0);
    // and the connection is usable afterwards
    await insert(db, "suppliers", { name: "C", category: "c", phone: "3", dues: 0 });
    assert.equal((await db.get<{ c: number }>("SELECT COUNT(*) AS c FROM suppliers"))!.c, 1);
});

test("mutex runs overlapping requests one after another", async () => {
    const m = new Mutex();
    const log: string[] = [];
    const slow = (name: string, ms: number) =>
        m.run(async () => {
            log.push(`start ${name}`);
            await new Promise((r) => setTimeout(r, ms));
            log.push(`end ${name}`);
        });
    await Promise.all([slow("a", 30), slow("b", 1), slow("c", 1)]);
    assert.deepEqual(log, ["start a", "end a", "start b", "end b", "start c", "end c"]);
    // a failing task must not block the queue
    await assert.rejects(() => m.run(async () => { throw new Error("x"); }));
    assert.equal(await m.run(async () => 42), 42);
});

test("foreign keys are enforced (explicit deletes in services keep them satisfied)", async () => {
    const db = await newDb();
    await assert.rejects(() => insert(db, "purchase_products", { purchase_id: 1, product_id: 1, quantity: 1, unit_price: 1, total: 1 }));
});
