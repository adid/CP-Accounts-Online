import axios, {
    AxiosAdapter,
    AxiosError,
    AxiosResponse,
    CanceledError,
    InternalAxiosRequestConfig,
} from "axios";
import Cookies from "js-cookie";
import { getDb, requestMutex } from "./bootstrap";
import { handleRequest } from "./router";

/**
 * Replaces the network layer of axios. Every `axios.get("/products")`, `axios.post(".../purchase")` …
 * in the existing screens is answered by the on-device SQLite database instead of a Laravel server.
 */

const API_PREFIX = /^\/api(?=\/|$)/;

function resolveUrl(config: InternalAxiosRequestConfig): URL {
    let u = config.url ?? "";
    if (!/^https?:\/\//i.test(u)) {
        u = `${(config.baseURL ?? "http://local/api").replace(/\/+$/, "")}/${u.replace(/^\/+/, "")}`;
    }
    return new URL(u, "http://local");
}

function readToken(config: InternalAxiosRequestConfig): string | null {
    const h: any = config.headers;
    const raw: string | undefined = (typeof h?.get === "function" ? h.get("Authorization") : h?.Authorization) as any;
    if (raw) return String(raw).replace(/^Bearer\s+/i, "");
    return Cookies.get("authToken") ?? null;
}

function parseBody(data: unknown): any {
    if (data === undefined || data === null || data === "") return {};
    if (typeof data === "string") {
        try {
            return JSON.parse(data);
        } catch {
            return {};
        }
    }
    return data;
}

function collectQuery(url: URL, params: unknown): Record<string, string> {
    const q: Record<string, string> = {};
    url.searchParams.forEach((v, k) => (q[k] = v));
    if (params && typeof params === "object") {
        for (const [k, v] of Object.entries(params as Record<string, unknown>)) {
            if (v !== undefined && v !== null) q[k] = String(v);
        }
    }
    return q;
}

function respond(config: InternalAxiosRequestConfig, status: number, data: unknown, request: unknown): AxiosResponse {
    const response: AxiosResponse = { data, status, statusText: String(status), headers: {}, config, request };
    const ok = !config.validateStatus || config.validateStatus(status);
    if (ok) return response;
    throw new AxiosError(
        `Request failed with status code ${status}`,
        status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST,
        config,
        request,
        response
    );
}

export const localAdapter: AxiosAdapter = async (config) => {
    config.cancelToken?.throwIfRequested();
    if (config.signal?.aborted) throw new CanceledError(undefined, config);

    const url = resolveUrl(config);
    const path = url.pathname.replace(API_PREFIX, "") || "/";
    const method = (config.method ?? "get").toUpperCase();
    const request = { path, method };

    try {
        const db = await getDb();

        // Exports are generated on the device (the Laravel version produced them on the server).
        if (method === "GET" && (path === "/inventory/export/pdf" || path === "/inventory/export/excel")) {
            const rows = await requestMutex.run(async () => (await import("./services/inventory")).exportRows(db));
            const { buildInventoryPdf, buildInventoryXlsx } = await import("../exports");
            const blob = path.endsWith("pdf") ? await buildInventoryPdf(rows) : await buildInventoryXlsx(rows);
            return respond(config, 200, blob, request);
        }

        const result = await requestMutex.run(async () => {
            const res = await handleRequest(db, {
                method,
                path,
                query: collectQuery(url, config.params),
                body: parseBody(config.data),
                token: readToken(config),
            });
            if (method !== "GET") await db.flush?.();
            return res;
        });

        if (config.cancelToken?.reason) throw config.cancelToken.reason;
        // Same shape the network would deliver: plain JSON.
        const data = result.body === "" || result.body === undefined ? "" : JSON.parse(JSON.stringify(result.body));
        return respond(config, result.status, data, request);
    } catch (e) {
        if (e instanceof AxiosError || axios.isCancel(e)) throw e;
        throw new AxiosError(
            (e as Error)?.message ?? "Local database error",
            AxiosError.ERR_NETWORK,
            config,
            request
        );
    }
};

let installed = false;
export function installLocalApi() {
    if (installed) return;
    installed = true;
    axios.defaults.adapter = localAdapter;
}
