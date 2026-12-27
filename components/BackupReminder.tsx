"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { getLastBackupAt } from "@/lib/backupClient";

const STALE_DAYS = 7;

/** Data only lives on this tablet, so nag (politely) when there has been no backup for a week. */
export default function BackupReminder() {
    const [days, setDays] = useState<number | null>(null);
    const [dismissed, setDismissed] = useState(false);

    useEffect(() => {
        const last = getLastBackupAt();
        setDays(last ? Math.floor((Date.now() - last.getTime()) / 86_400_000) : Infinity);
    }, []);

    if (dismissed || days === null || days < STALE_DAYS) return null;

    return (
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0" aria-hidden="true" />
            <p className="flex-1">
                {days === Infinity
                    ? "You have never backed up this data."
                    : `Last backup was ${days} days ago.`}{" "}
                Everything is stored only on this device – if it is lost, reset or the app is uninstalled, the
                accounts are gone.{" "}
                <Link href="/backup" className="font-semibold underline">
                    Back up now
                </Link>
            </p>
            <button onClick={() => setDismissed(true)} aria-label="Dismiss" className="p-1 hover:bg-amber-100 rounded">
                <X className="h-4 w-4" />
            </button>
        </div>
    );
}
