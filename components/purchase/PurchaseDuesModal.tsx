"use client";

import React, { useEffect, useState, useCallback, memo } from "react";
import { X, Calendar, FileText, Receipt } from "lucide-react";
import axios from "@/lib/axios";

interface Purchase {
    id: number;
    date: string;
    total: number;
    due: number;
    payment_status: "paid" | "due";
}

interface PurchaseDuesModalProps {
    supplierId: number;
    supplierName: string;
    onClose: () => void;
}

const PurchaseDuesModal = memo(function PurchaseDuesModal({
    supplierId,
    supplierName,
    onClose,
}: PurchaseDuesModalProps) {
    const [purchases, setPurchases] = useState<Purchase[]>([]);
    const [totalDue, setTotalDue] = useState(0);
    const [loading, setLoading] = useState(true);

    const fetchSupplierDues = useCallback(async () => {
        try {
            setLoading(true);
            const authToken = localStorage.getItem("authToken");
            // Use correct API endpoint: GET /api/supplier/{id}/dues
            const response = await axios.get(`/supplier/${supplierId}/dues`, {
                headers: {
                    Authorization: `Bearer ${authToken}`,
                    Accept: "application/json",
                },
            });

            if (response.data.status) {
                setPurchases(response.data.data.purchases || []);
                setTotalDue(response.data.data.total_due || 0);
            }
        } catch (error) {
            console.error("Error fetching supplier dues:", error);
        } finally {
            setLoading(false);
        }
    }, [supplierId]);

    useEffect(() => {
        fetchSupplierDues();
    }, [fetchSupplierDues]);

    return (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-3xl w-full max-h-[85vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="border-b border-slate-100 bg-slate-50 px-5 py-4 flex items-center justify-between flex-shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 bg-red-100 rounded-lg flex items-center justify-center">
                            <Receipt className="h-5 w-5 text-red-600" />
                        </div>
                        <div>
                            <h3 className="font-semibold text-slate-800">
                                Purchase-wise Dues
                            </h3>
                            <p className="text-sm text-slate-500">
                                {supplierName}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-200 transition-colors"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="p-5 overflow-y-auto flex-1">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center gap-3 py-12">
                            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-red-600"></div>
                            <p className="text-slate-500 text-sm">
                                Loading purchases...
                            </p>
                        </div>
                    ) : purchases.length === 0 ? (
                        <div className="text-center py-12">
                            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-emerald-100 mb-3">
                                <FileText className="h-7 w-7 text-emerald-600" />
                            </div>
                            <p className="text-slate-700 font-medium mb-1">
                                No pending dues
                            </p>
                            <p className="text-slate-500 text-sm">
                                All purchases have been paid
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Summary Card */}
                            <div className="bg-red-50 rounded-xl p-4 mb-4">
                                <div className="grid grid-cols-3 gap-4">
                                    <div>
                                        <p className="text-xs text-red-600 font-medium mb-1">
                                            Total Amount
                                        </p>
                                        <p className="text-xl font-bold text-red-700">
                                            ৳
                                            {purchases
                                                .reduce(
                                                    (sum, p) =>
                                                        sum +
                                                        Number(p.total || 0),
                                                    0
                                                )
                                                .toLocaleString("en-BD", {
                                                    minimumFractionDigits: 2,
                                                })}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-red-600 font-medium mb-1">
                                            Outstanding
                                        </p>
                                        <p className="text-xl font-bold text-red-700">
                                            ৳
                                            {Number(totalDue).toLocaleString(
                                                "en-BD",
                                                { minimumFractionDigits: 2 }
                                            )}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs text-red-600 font-medium mb-1">
                                            Due Purchases
                                        </p>
                                        <p className="text-xl font-bold text-red-700">
                                            {purchases.length}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Purchases Table */}
                            <div className="bg-slate-50 rounded-xl overflow-hidden">
                                <table className="w-full">
                                    <thead className="bg-gradient-to-r from-red-500 to-red-600 text-white">
                                        <tr>
                                            <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wider">
                                                Purchase ID
                                            </th>
                                            <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wider">
                                                Date
                                            </th>
                                            <th className="px-4 py-2.5 text-right text-xs font-medium uppercase tracking-wider">
                                                Total
                                            </th>
                                            <th className="px-4 py-2.5 text-right text-xs font-medium uppercase tracking-wider">
                                                Due
                                            </th>
                                            <th className="px-4 py-2.5 text-center text-xs font-medium uppercase tracking-wider">
                                                Status
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 bg-white">
                                        {purchases.map((purchase) => (
                                            <tr
                                                key={purchase.id}
                                                className="hover:bg-slate-50 transition-colors"
                                            >
                                                <td className="px-4 py-2.5">
                                                    <div className="flex items-center gap-2">
                                                        <FileText className="h-4 w-4 text-slate-400" />
                                                        <span className="text-sm font-medium text-slate-800">
                                                            PO-
                                                            {purchase.id
                                                                .toString()
                                                                .padStart(
                                                                    6,
                                                                    "0"
                                                                )}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-2.5">
                                                    <div className="flex items-center gap-1.5 text-sm text-slate-600">
                                                        <Calendar className="h-3.5 w-3.5" />
                                                        {new Date(
                                                            purchase.date
                                                        ).toLocaleDateString(
                                                            "en-GB"
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-2.5 text-right text-sm font-medium text-slate-700">
                                                    ৳
                                                    {Number(
                                                        purchase.total
                                                    ).toFixed(2)}
                                                </td>
                                                <td className="px-4 py-2.5 text-right text-sm font-bold text-red-600">
                                                    ৳
                                                    {Number(
                                                        purchase.due
                                                    ).toFixed(2)}
                                                </td>
                                                <td className="px-4 py-2.5 text-center">
                                                    <span
                                                        className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                                                            purchase.payment_status ===
                                                            "paid"
                                                                ? "bg-emerald-100 text-emerald-700"
                                                                : "bg-amber-100 text-amber-700"
                                                        }`}
                                                    >
                                                        {purchase.payment_status ===
                                                        "paid"
                                                            ? "Paid"
                                                            : "Due"}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </div>

                {/* Footer */}
                <div className="border-t border-slate-100 px-5 py-4 flex justify-end flex-shrink-0">
                    <button
                        onClick={onClose}
                        className="px-5 py-2 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-colors font-medium"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
});

export default PurchaseDuesModal;
