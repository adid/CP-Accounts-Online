import type { Db } from "./db";
import { ValidationError } from "./errors";

/**
 * A compact re-implementation of the Laravel validation rules your controllers used:
 * required, nullable, sometimes, string, numeric, integer, boolean, array, email, date,
 * confirmed, in:, min:, max:, unique:table,column[,ignoreId], exists:table,column,
 * required_with:field  – plus wildcard keys such as "products.*.product_id".
 */

export type CustomRule = (value: any, attribute: string, data: any) => string | null | Promise<string | null>;
export type RuleSet = string | (string | CustomRule)[];

const isBlank = (v: any) => v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);

/** Laravel's ConvertEmptyStringsToNull + TrimStrings middleware. */
export function normalizeInput(value: any): any {
    if (typeof value === "string") {
        const t = value.trim();
        return t === "" ? null : t;
    }
    if (Array.isArray(value)) return value.map(normalizeInput);
    if (value && typeof value === "object") {
        const out: Record<string, any> = {};
        for (const [k, v] of Object.entries(value)) out[k] = normalizeInput(v);
        return out;
    }
    return value;
}

function getPath(obj: any, path: string[]): { found: boolean; value: any } {
    let cur = obj;
    for (const seg of path) {
        if (cur !== null && typeof cur === "object" && seg in cur) cur = cur[seg];
        else return { found: false, value: undefined };
    }
    return { found: true, value: cur };
}

function expandKeys(data: any, key: string): string[] {
    const segs = key.split(".");
    let paths: string[][] = [[]];
    for (const seg of segs) {
        const next: string[][] = [];
        for (const p of paths) {
            if (seg === "*") {
                const { value } = getPath(data, p);
                if (Array.isArray(value)) value.forEach((_, i) => next.push([...p, String(i)]));
                else if (value && typeof value === "object") Object.keys(value).forEach((k) => next.push([...p, k]));
            } else next.push([...p, seg]);
        }
        paths = next;
    }
    return paths.map((p) => p.join("."));
}

const label = (attr: string) => attr.split(".").slice(-1)[0].replace(/_/g, " ");
const isNumeric = (v: any) =>
    (typeof v === "number" && Number.isFinite(v)) ||
    (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)));
const isInteger = (v: any) =>
    (typeof v === "number" && Number.isInteger(v)) || (typeof v === "string" && /^[+-]?\d+$/.test(v.trim()));

function sizeOf(v: any, kinds: Set<string>): number {
    if (kinds.has("numeric") || kinds.has("integer")) return Number(v);
    if (Array.isArray(v)) return v.length;
    return String(v).length;
}

export async function validate(
    db: Db,
    input: any,
    rules: Record<string, RuleSet>,
    opts: { uniqueIgnore?: Record<string, number | string> } = {}
): Promise<any> {
    const data = input ?? {};
    const errors: Record<string, string[]> = {};
    const add = (attr: string, msg: string) => {
        (errors[attr] ||= []).push(msg);
    };

    for (const [ruleKey, ruleSet] of Object.entries(rules)) {
        const list = Array.isArray(ruleSet) ? ruleSet : ruleSet.split("|");
        const strRules = list.filter((r): r is string => typeof r === "string");
        const custom = list.filter((r): r is CustomRule => typeof r === "function");
        const names = new Set(strRules.map((r) => r.split(":")[0]));
        const kinds = new Set([...names].filter((n) => ["numeric", "integer", "string", "array"].includes(n)));

        const attrs = ruleKey.includes("*") ? expandKeys(data, ruleKey) : [ruleKey];
        // A wildcard rule that matched nothing still has to trigger "required_with" – handled by parent rules.

        for (const attr of attrs) {
            const { found, value } = getPath(data, attr.split("."));

            // required_with:other
            let requiredWith = false;
            for (const r of strRules) {
                if (r.startsWith("required_with:")) {
                    const others = r.slice("required_with:".length).split(",");
                    // wildcard relative lookups: "adjustments" at the top level
                    requiredWith = others.some((o) => !isBlank(getPath(data, o.split(".")).value));
                }
            }
            const isRequired = names.has("required") || requiredWith;

            if (!found || value === undefined) {
                if (names.has("sometimes")) continue;
                if (isRequired) add(attr, `The ${label(attr)} field is required.`);
                continue;
            }
            if (value === null || value === "") {
                if (isRequired) {
                    add(attr, `The ${label(attr)} field is required.`);
                    continue;
                }
                if (names.has("nullable")) continue;
                // not nullable and present as null: Laravel fails type rules; keep it simple and report once
                if (kinds.size) add(attr, `The ${label(attr)} field must be ${kinds.has("array") ? "an array" : kinds.has("string") ? "a string" : "a number"}.`);
                continue;
            }
            if (isRequired && Array.isArray(value) && value.length === 0) {
                add(attr, `The ${label(attr)} field is required.`);
                continue;
            }

            for (const raw of strRules) {
                const [name, argStr] = [raw.split(":")[0], raw.includes(":") ? raw.slice(raw.indexOf(":") + 1) : ""];
                const args = argStr ? argStr.split(",") : [];
                switch (name) {
                    case "string":
                        if (typeof value !== "string") add(attr, `The ${label(attr)} field must be a string.`);
                        break;
                    case "numeric":
                        if (!isNumeric(value)) add(attr, `The ${label(attr)} field must be a number.`);
                        break;
                    case "integer":
                        if (!isInteger(value)) add(attr, `The ${label(attr)} field must be an integer.`);
                        break;
                    case "boolean":
                        if (![true, false, 0, 1, "0", "1"].includes(value)) add(attr, `The ${label(attr)} field must be true or false.`);
                        break;
                    case "array":
                        if (!Array.isArray(value)) add(attr, `The ${label(attr)} field must be an array.`);
                        break;
                    case "email":
                        if (typeof value !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
                            add(attr, `The ${label(attr)} field must be a valid email address.`);
                        break;
                    case "date":
                        if (typeof value !== "string" || Number.isNaN(Date.parse(value)))
                            add(attr, `The ${label(attr)} field must be a valid date.`);
                        break;
                    case "in":
                        if (!args.includes(String(value))) add(attr, `The selected ${label(attr)} is invalid.`);
                        break;
                    case "min": {
                        const min = Number(args[0]);
                        if (kinds.size === 0 && !isNumeric(value)) break;
                        if (sizeOf(value, kinds) < min)
                            add(
                                attr,
                                kinds.has("numeric") || kinds.has("integer")
                                    ? `The ${label(attr)} field must be at least ${min}.`
                                    : kinds.has("array")
                                    ? `The ${label(attr)} field must have at least ${min} items.`
                                    : `The ${label(attr)} field must be at least ${min} characters.`
                            );
                        break;
                    }
                    case "max": {
                        const max = Number(args[0]);
                        if (sizeOf(value, kinds) > max)
                            add(
                                attr,
                                kinds.has("numeric") || kinds.has("integer")
                                    ? `The ${label(attr)} field must not be greater than ${max}.`
                                    : `The ${label(attr)} field must not be greater than ${max} characters.`
                            );
                        break;
                    }
                    case "confirmed": {
                        const conf = getPath(data, [`${attr}_confirmation`]).value;
                        if (conf !== value) add(attr, `The ${label(attr)} field confirmation does not match.`);
                        break;
                    }
                    case "unique": {
                        const [table, column = attr, ignoreId] = args;
                        const ignore = ignoreId ?? opts.uniqueIgnore?.[ruleKey];
                        const row = ignore !== undefined && ignore !== ""
                            ? await db.get(`SELECT 1 AS x FROM ${table} WHERE ${column} = ? AND id != ? LIMIT 1`, [value, Number(ignore)])
                            : await db.get(`SELECT 1 AS x FROM ${table} WHERE ${column} = ? LIMIT 1`, [value]);
                        if (row) add(attr, `The ${label(attr)} has already been taken.`);
                        break;
                    }
                    case "exists": {
                        const [table, column = "id"] = args;
                        const row = await db.get(`SELECT 1 AS x FROM ${table} WHERE ${column} = ? LIMIT 1`, [value]);
                        if (!row) add(attr, `The selected ${label(attr)} is invalid.`);
                        break;
                    }
                    default:
                        break; // required, nullable, sometimes, required_with, default … handled above / ignored
                }
            }
            for (const fn of custom) {
                const msg = await fn(value, attr, data);
                if (msg) add(attr, msg);
            }
        }
    }

    if (Object.keys(errors).length) throw new ValidationError(errors);

    const topKeys = new Set(Object.keys(rules).map((k) => k.split(".")[0]));
    const validated: Record<string, any> = {};
    for (const k of topKeys) if (k in data && data[k] !== undefined) validated[k] = data[k];
    return validated;
}
