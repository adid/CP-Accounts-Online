"use client";

import React, { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { UserPlus, Loader2 } from "lucide-react";
import LayoutWrapper from "@/components/LayoutWrapper";
import api from "@/lib/axios";

interface UserRow {
    id: number;
    username: string;
    phone: string;
    email: string | null;
    role: "Owner" | "Manager" | "Employee";
}

const EMPTY = { username: "", phone: "", email: "", password: "", password_confirmation: "", role: "Manager" };

export default function UsersPage() {
    const [users, setUsers] = useState<UserRow[]>([]);
    const [form, setForm] = useState(EMPTY);
    const [saving, setSaving] = useState(false);
    const [forbidden, setForbidden] = useState(false);

    const load = useCallback(async () => {
        try {
            const res = await api.get("/users");
            setUsers(res.data.data);
        } catch (e: any) {
            if (e?.response?.status === 403) setForbidden(true);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (form.password !== form.password_confirmation) return toast.error("Passwords do not match.");
        try {
            setSaving(true);
            await api.post("/auth/register", form);
            toast.success("User added");
            setForm(EMPTY);
            await load();
        } catch (err: any) {
            const data = err?.response?.data;
            const first = data?.errors ? (Object.values(data.errors).flat() as string[])[0] : null;
            toast.error(first || data?.message || "Could not add user");
        } finally {
            setSaving(false);
        }
    };

    const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/40";

    return (
        <LayoutWrapper>
            <div className="max-w-3xl space-y-6">
                <h1 className="text-2xl font-bold text-slate-900">Users</h1>
                {forbidden ? (
                    <p className="text-amber-700 font-medium">Only the Owner can manage users.</p>
                ) : (
                    <>
                        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="bg-slate-50 text-left text-slate-600">
                                    <tr>
                                        <th className="px-4 py-3">Username</th>
                                        <th className="px-4 py-3">Phone</th>
                                        <th className="px-4 py-3">Role</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {users.map((u) => (
                                        <tr key={u.id} className="border-t border-slate-100">
                                            <td className="px-4 py-3 font-medium">{u.username}</td>
                                            <td className="px-4 py-3">{u.phone}</td>
                                            <td className="px-4 py-3">{u.role}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <form onSubmit={submit} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
                            <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                                <UserPlus className="h-5 w-5" /> Add a user
                            </h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <input className={input} placeholder="Username" required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
                                <input className={input} placeholder="Phone" required type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                                <input className={input} placeholder="Email (optional)" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                                <select className={input} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                                    <option>Manager</option>
                                    <option>Employee</option>
                                    <option>Owner</option>
                                </select>
                                <input className={input} placeholder="Password (min 8)" required minLength={8} type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                                <input className={input} placeholder="Confirm password" required minLength={8} type="password" value={form.password_confirmation} onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })} />
                            </div>
                            <p className="text-xs text-slate-500">Managers can use everything except user management; Employees cannot open Products.</p>
                            <button disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 font-semibold text-white disabled:opacity-60">
                                {saving && <Loader2 className="h-4 w-4 animate-spin" />} Add user
                            </button>
                        </form>
                    </>
                )}
            </div>
        </LayoutWrapper>
    );
}
