import { HttpError } from "../errors";
import { getAccount, pick, update } from "../repo";
import { ser } from "../serialize";
import { ApiContext, ApiResult, json } from "../types";
import { validate } from "../validate";
import { checkPassword, hashPassword } from "./auth";

export async function getProfile({ user }: ApiContext): Promise<ApiResult> {
    return json({ user: ser("users", user), can_edit_company: user!.role === "Owner" });
}

export async function updateProfile({ db, user, body }: ApiContext): Promise<ApiResult> {
    const uid = user!.id;
    await validate(db, body, {
        username: `sometimes|string|max:255|unique:users,username,${uid}`,
        phone: `sometimes|string|max:20|unique:users,phone,${uid}`,
        email: `sometimes|email|max:255|unique:users,email,${uid}`,
        bank_name: "nullable|string|max:255",
        bank_account_number: "nullable|string|max:255",
        bank_branch: "nullable|string|max:255",
    });
    const fields = pick(body ?? {}, ["username", "phone", "email", "bank_name", "bank_account_number", "bank_branch"]);
    if (Object.keys(fields).length) await update(db, "users", uid, fields);
    const fresh = await db.get(`SELECT * FROM users WHERE id = ?`, [uid]);
    return json({ message: "Profile updated successfully", user: ser("users", fresh) });
}

export async function updatePassword({ db, user, body }: ApiContext): Promise<ApiResult> {
    const v = await validate(db, body, {
        current_password: "required|string",
        new_password: "required|string|min:8|confirmed",
    });
    if (!(await checkPassword(v.current_password, user!.password))) {
        return json({ message: "Current password is incorrect" }, 400);
    }
    await update(db, "users", user!.id, { password: await hashPassword(v.new_password) });
    return json({ message: "Password updated successfully" });
}

export async function getCompanyInfo({ db, user }: ApiContext): Promise<ApiResult> {
    if (user!.role !== "Owner") {
        throw new HttpError(403, { message: "Unauthorized. Only Owner can access company information" });
    }
    return json(ser("my_account", await getAccount(db)));
}

export async function updateCompanyInfo({ db, user, body }: ApiContext): Promise<ApiResult> {
    if (user!.role !== "Owner") {
        throw new HttpError(403, { message: "Unauthorized. Only Owner can update company information" });
    }
    await validate(db, body, {
        owner_name: "sometimes|string|max:255",
        business_name: "sometimes|string|max:255",
        phone: "nullable|string|max:20",
        email: "nullable|email|max:255",
        address: "nullable|string",
        bank_name: "nullable|string|max:255",
        bank_account_number: "nullable|string|max:255",
        bank_branch: "nullable|string|max:255",
        additional_info: "nullable|string",
    });
    await getAccount(db);
    const fields = pick(body ?? {}, [
        "owner_name",
        "business_name",
        "phone",
        "email",
        "address",
        "bank_name",
        "bank_account_number",
        "bank_branch",
        "additional_info",
    ]);
    if (Object.keys(fields).length) await update(db, "my_account", 1, fields);
    return json({
        message: "Company information updated successfully",
        data: ser("my_account", await getAccount(db)),
    });
}
