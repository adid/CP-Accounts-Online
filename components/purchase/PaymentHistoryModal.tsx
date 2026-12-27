"use client";

import React, { useEffect, useState, useCallback, memo } from "react";
import {
    X,
    Calendar,
    CreditCard,
    FileText,
    User,
    Banknote,
    Building2,
    Wallet,
} from "lucide-react";
import axios from "@/lib/axios";

interface PaymentHistory {
    id: number;
    amount: number;
    payment_date: string;
    payment_method: string;
    reference_number: string | null;
    created_at: string;
    user_name: string;
    purchases_affected: Array<{
        purchase_id: number;
        amount_paid: number;
        status: string;
    }>;
}

interface PaymentHistoryModalProps {
    supplierId: number;
    supplierName: string;
    onClose: () => void;
}

const getPaymentMethodIcon = (method: string) => {
    switch (method?.toLowerCase()) {
        case "bank":
            return Building2;
        case "mobile":
            return Wallet;
        default:
            return Banknote;
    }
};

const PaymentHistoryModal = memo(function PaymentHistoryModal({
    supplierId,
    supplierName,
    onClose,
}: PaymentHistoryModalProps) {
    const [payments, setPayments] = useState<PaymentHistory[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchPaymentHistory = useCallback(async () => {
        try {
            setLoading(true);
            const authToken = localStorage.getItem("authToken");
            // Use correct API endpoint: GET /api/supplier/{id}/payment-history
            const response = await axios.get(
                `/supplier/${supplierId}/payment-history`,
                {
                    headers: {
                        Authorization: `Bearer ${authToken}`,
                        Accept: "application/json",
                    },
                }
            );

            if (response.data.status) {
                setPayments(response.data.data);
            }
        } catch (error) {
            console.error("Error fetching payment history:", error);
        } finally {
            setLoading(false);
        }
    }, [supplierId]);

    useEffect(() => {
        fetchPaymentHistory();
    }, [fetchPaymentHistory]);

    return (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="border-b border-slate-100 bg-slate-50 px-5 py-4 flex items-center justify-between flex-shrink-0">
                    <div>
                        <h3 className="text-lg font-semibold text-slate-800">
                            Payment History
                        </h3>
                        <p className="text-sm text-slate-500">{supplierName}</p>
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
                                Loading payment history...
                            </p>
                        </div>
                    ) : payments.length === 0 ? (
                        <div className="text-center py-12">
                            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-slate-100 mb-3">
                                <CreditCard className="h-7 w-7 text-slate-400" />
                            </div>
                            <p className="text-slate-700 font-medium mb-1">
                                No payment history
                            </p>
                            <p className="text-slate-500 text-sm">
                                No payments have been made yet
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {payments.map((payment) => {
                                const MethodIcon = getPaymentMethodIcon(
                                    payment.payment_method
                                );
                                return (
                                    <div
                                        key={payment.id}
                                        className="bg-slate-50 rounded-xl overflow-hidden"
                                    >
                                        {/* Payment Header */}
                                        <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 px-4 py-3">
                                            <div className="flex justify-between items-center">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-9 w-9 bg-white/20 rounded-lg flex items-center justify-center">
                                                        <MethodIcon className="h-4 w-4 text-white" />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-medium text-white/90">
                                                            Payment #
                                                            {payment.id}
                                                        </p>
                                                        <div className="flex items-center gap-3 text-xs text-white/70 mt-0.5">
                                                            <span className="flex items-center gap-1">
                                                                <Calendar className="h-3 w-3" />
                                                                {new Date(
                                                                    payment.payment_date ||
                                                                        payment.created_at
                                                                ).toLocaleDateString(
                                                                    "en-GB",
                                                                    {
                                                                        day: "2-digit",
                                                                        month: "short",
                                                                        year: "numeric",
                                                                    }
                                                                )}
                                                            </span>
                                                            <span className="flex items-center gap-1">
                                                                <User className="h-3 w-3" />
                                                                {
                                                                    payment.user_name
                                                                }
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-xs text-white/70">
                                                        Amount Paid
                                                    </p>
                                                    <p className="text-xl font-bold text-white">
                                                        ৳
                                                        {Number(
                                                            payment.amount
                                                        ).toFixed(2)}
                                                    </p>
                                                    {payment.reference_number && (
                                                        <p className="text-xs text-white/60 mt-0.5">
                                                            Ref:{" "}
                                                            {
                                                                payment.reference_number
                                                            }
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Payment Method Badge */}
                                        <div className="px-4 py-2 bg-slate-100 border-b border-slate-200 flex items-center gap-2">
                                            <span className="text-xs text-slate-500">
                                                Method:
                                            </span>
                                            <span className="px-2 py-0.5 text-xs font-medium bg-white text-slate-700 rounded-full capitalize">
                                                {payment.payment_method ||
                                                    "Cash"}
                                            </span>
                                        </div>

                                        {/* Affected Purchases */}
                                        {payment.purchases_affected &&
                                            payment.purchases_affected.length >
                                                0 && (
                                                <div className="p-3">
                                                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
                                                        Purchases Affected
                                                    </p>
                                                    <div className="space-y-1.5">
                                                        {payment.purchases_affected.map(
                                                            (affected, idx) => (
                                                                <div
                                                                    key={idx}
                                                                    className="flex justify-between items-center p-2.5 bg-white rounded-lg"
                                                                >
                                                                    <div className="flex items-center gap-2">
                                                                        <FileText className="h-4 w-4 text-slate-400" />
                                                                        <span className="text-sm font-medium text-slate-800">
                                                                            PO-
                                                                            {affected.purchase_id
                                                                                .toString()
                                                                                .padStart(
                                                                                    6,
                                                                                    "0"
                                                                                )}
                                                                        </span>
                                                                        <span
                                                                            className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                                                                                affected.status ===
                                                                                "fully_paid"
                                                                                    ? "bg-emerald-100 text-emerald-700"
                                                                                    : "bg-amber-100 text-amber-700"
                                                                            }`}
                                                                        >
                                                                            {affected.status ===
                                                                            "fully_paid"
                                                                                ? "Fully Paid"
                                                                                : "Partial"}
                                                                        </span>
                                                                    </div>
                                                                    <span className="text-sm font-medium text-slate-800">
                                                                        ৳
                                                                        {Number(
                                                                            affected.amount_paid
                                                                        ).toFixed(
                                                                            2
                                                                        )}
                                                                    </span>
                                                                </div>
                                                            )
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="border-t border-slate-100 bg-slate-50 px-5 py-3 flex justify-end flex-shrink-0">
                    <button
                        onClick={onClose}
                        className="px-5 py-2 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-colors font-medium text-sm"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
});

export default PaymentHistoryModal;
