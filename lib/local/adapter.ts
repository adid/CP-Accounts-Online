import axios, { AxiosAdapter, AxiosError, AxiosResponse } from "axios";
import Cookies from "js-cookie";

// Replaces the on-device database: every existing axios call now goes to Apps Script.
const SCRIPT_URL = process.env.NEXT_PUBLIC_SCRIPT_URL ?? "";

export const localAdapter: AxiosAdapter = async (config) => {
    let u = config.url ?? "";
    if (!/^https?:\/\//i.test(u)) u = `${(config.baseURL ?? "http://local/api").replace(/\/+$/, "")}/${u.replace(/^\/+/, "")}`;
    const url = new URL(u, "http://local");
    const path = url.pathname.replace(/^\/api(?=\/|$)/, "").replace(/\/+$/, "") || "/";
    const method = (config.method ?? "get").toUpperCase();

    const query: Record<string, string> = {};
    url.searchParams.forEach((v, k) => (query[k] = v));
    for (const [k, v] of Object.entries(config.params ?? {})) if (v != null) query[k] = String(v);

    let result: { status: number; body: any };
    if (path === "/sanctum/csrf-cookie") {
        result = { status: 204, body: "" }; // left over from Laravel, nothing to do
    } else {
        try {
            // text/plain on purpose: it avoids a browser pre-check that Apps Script cannot answer
            const res = await fetch(SCRIPT_URL, {
                method: "POST",
                headers: { "Content-Type": "text/plain;charset=utf-8" },
                body: JSON.stringify({
                    method,
                    path,
                    query,
                    body: typeof config.data === "string" ? JSON.parse(config.data) : config.data ?? {},
                    token: Cookies.get("authToken") ?? null,
                }),
            });
            result = await res.json();
        } catch (e) {
            throw new AxiosError("No connection to the server", AxiosError.ERR_NETWORK, config);
        }
    }

    const response: AxiosResponse = { data: result.body, status: result.status, statusText: String(result.status), headers: {}, config };
    if (!config.validateStatus || config.validateStatus(result.status)) return response;
    throw new AxiosError(`Request failed with status code ${result.status}`, AxiosError.ERR_BAD_REQUEST, config, undefined, response);
};

let installed = false;
export function installLocalApi() {
    if (installed) return;
    installed = true;
    axios.defaults.adapter = localAdapter;
}
