export class HttpError extends Error {
    status: number;
    body: any;
    constructor(status: number, body: any) {
        super(typeof body?.message === "string" ? body.message : `HTTP ${status}`);
        this.status = status;
        this.body = body;
    }
}

export class ValidationError extends HttpError {
    constructor(errors: Record<string, string[]>) {
        const all = Object.values(errors).flat();
        const extra = all.length - 1;
        const message =
            all.length === 0
                ? "The given data was invalid."
                : extra > 0
                ? `${all[0]} (and ${extra} more error${extra > 1 ? "s" : ""})`
                : all[0];
        super(422, { message, errors });
    }
}

export const notFound = (model: string, id: string | number) =>
    new HttpError(404, { message: `No query results for model [App\\Models\\${model}] ${id}` });
