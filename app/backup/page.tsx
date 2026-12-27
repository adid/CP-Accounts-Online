"use client";

import React, { useEffect, useRef, useState } from "react";
import Swal from "sweetalert2";
import toast from "react-hot-toast";
import Cookies from "js-cookie";
import { DatabaseBackup, Upload, ShieldCheck, Loader2 } from "lucide-react";
import LayoutWrapper from "@/components/LayoutWrapper";
import { backupNow, getLastBackupAt, readBackupFile, restoreFromBackup, tableCounts } from "@/lib/backupClient";
import { goTo } from "@/lib/native";

export default function BackupPage() {
    const [busy, setBusy] = useState<"backup" | "restore" | null>(null);
    const [last, setLast] = useState<Date | null>(null);
    const [counts, setCounts] = useState<Record<string, number> | null>(null);
    const [role, setRole] = useState<string | null>(null);
    const fileRef = useRef<HTMLInputElement>(null);

    const refresh = async () => {
        setLast(getLastBackupAt());
        try {
            setCounts(await tableCounts());
        } catch {
            setCounts(null);
        }
    };

    useEffect(() => {
        refresh();
        try {
            setRole(JSON.parse(localStorage.getItem("authUser") || "{}")?.role ?? null);
        } catch {
            setRole(null);
        }
    }, []);

    const handleBackup = async () => {
        try {
            setBusy("backup");
            await backupNow();
            toast.success("Backup file created. Save it to Drive / Files or send it to yourself.");
            await refresh();
        } catch (e: any) {
            toast.error(e?.message || "Backup failed");
        } finally {
            setBusy(null);
        }
    };

    const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        try {
            setBusy("restore");
            const data = await readBackupFile(file);
            const rows = Object.values(data.tables).reduce((s, t) => s + t.length, 0);
            const ok = await Swal.fire({
                title: "Replace ALL data on this device?",
                html: `The backup from <b>${data.exported_at}</b> contains ${rows} records.<br/>Everything currently stored here will be <b>deleted and replaced</b>.`,
                icon: "warning",
                showCancelButton: true,
                confirmButtonText: "Yes, restore",
                confirmButtonColor: "#dc2626",
            });
            if (!ok.isConfirmed) return;
            await restoreFromBackup(data);
            await Swal.fire({ title: "Restored", text: "Please sign in again.", icon: "success" });
            Cookies.remove("authToken");
            localStorage.removeItem("authUser");
            goTo("/auth");
        } catch (err: any) {
            toast.error(err?.message || "Restore failed – nothing was changed");
        } finally {
            setBusy(null);
        }
    };

    const days = last ? Math.floor((Date.now() - last.getTime()) / 86_400_000) : null;

    return (
        <LayoutWrapper>
            <div className="max-w-2xl space-y-6">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Backup &amp; Restore</h1>
                    <p className="text-sm text-slate-500 mt-1">
                        All your data is stored only on this device. A backup is a single file you keep somewhere safe
                        (Google Drive, another phone, e-mail).
                    </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
                    <div className="flex items-center gap-3">
                        <ShieldCheck className={`h-6 w-6 ${days !== null && days < 7 ? "text-green-600" : "text-amber-500"}`} />
                        <div>
                            <p className="font-semibold text-slate-800">
                                {last ? `Last backup: ${last.toLocaleString()}` : "No backup made yet"}
                            </p>
                            {days !== null && <p className="text-xs text-slate-500">{days} day(s) ago</p>}
                        </div>
                    </div>
                    {counts && (
                        <p className="text-sm text-slate-600">
                            On this device now: {counts.products} products, {counts.suppliers} suppliers,{" "}
                            {counts.purchases} purchases, {counts.daily_sales} daily sales records,{" "}
                            {counts.transactions} cash/bank transactions.
                        </p>
                    )}
                    <button
                        onClick={handleBackup}
                        disabled={busy !== null}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-red-700 px-5 py-3 font-semibold text-white shadow disabled:opacity-60"
                    >
                        {busy === "backup" ? <Loader2 className="h-5 w-5 animate-spin" /> : <DatabaseBackup className="h-5 w-5" />}
                        Create backup now
                    </button>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
                    <h2 className="font-semibold text-slate-800">Restore from a backup file</h2>
                    <p className="text-sm text-slate-500">
                        Use this on a new tablet, or after a reset. It replaces everything stored on this device with
                        the contents of the file (a backup exported from the old Laravel/MySQL system also works – see
                        the README).
                    </p>
                    {role === "Owner" ? (
                        <>
                            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={handleFile} />
                            <button
                                onClick={() => fileRef.current?.click()}
                                disabled={busy !== null}
                                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
                            >
                                {busy === "restore" ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
                                Choose backup file…
                            </button>
                        </>
                    ) : (
                        <p className="text-sm font-medium text-amber-700">Only the Owner can restore a backup.</p>
                    )}
                </div>
            </div>
        </LayoutWrapper>
    );
}
