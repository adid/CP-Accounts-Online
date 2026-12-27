"use client";

import React, { useState, useCallback, useEffect, memo } from "react";
import {
    X,
    CreditCard,
    AlertCircle,
    Wallet,
    Banknote,
    Building2,
} from "lucide-react";
import axios from "@/lib/axios";
import toast from "react-hot-toast";

interface PaymentModalProps {
    supplierId: number;
    supplierName: string;
    totalDue: number;
    onClose: () => void;
    onPaymentSuccess: () => void;
}

const PAYMENT_METHODS = [
    { id: "cash", label: "Cash", icon: Banknote, enabled: true },
    { id: "bank", label: "Bank Transfer", icon: Building2, enabled: false },
    { id: "mobile", label: "Mobile Banking", icon: Wallet, enabled: false },
];

const PaymentModal = memo(function PaymentModal({
    supplierId,
    supplierName,
    totalDue,
    onClose,
    onPaymentSuccess,
}: PaymentModalProps) {
    const [amount, setAmount] = useState("");
    const [paymentDate, setPaymentDate] = useState(
        new Date().toISOString().split("T")[0],
    );
    const [paymentMethod, setPaymentMethod] = useState("cash");
    const [referenceNumber, setReferenceNumber] = useState("");
    const [processing, setProcessing] = useState(false);
    const [currentCashBalance, setCurrentCashBalance] = useState<number | null>(
        null,
    );
    const [loadingBalance, setLoadingBalance] = useState(true);

    // Fetch current cash balance on mount
    useEffect(() => {
        const fetchCashBalance = async () => {
            try {
                const authToken = localStorage.getItem("authToken");
                const response = await axios.get("/accounts/my-account", {
                    headers: {
                        Authorization: `Bearer ${authToken}`,
                        Accept: "application/json",
                    },
                });
                if (response.data?.current_cash_balance !== undefined) {
                    setCurrentCashBalance(
                        parseFloat(response.data.current_cash_balance) || 0,
                    );
                }
            } catch (error) {
                console.error("Failed to fetch cash balance:", error);
                toast.error("Failed to fetch cash balance");
            } finally {
                setLoadingBalance(false);
            }
        };
        fetchCashBalance();
    }, []);

    const handleSubmit = useCallback(
        async (e: React.FormEvent) => {
            e.preventDefault();

            const paymentAmount = parseFloat(amount);
            if (isNaN(paymentAmount) || paymentAmount <= 0) {
                toast.error("Please enter a valid payment amount");
                return;
            }

            if (paymentAmount > totalDue) {
                toast.error("Payment amount cannot exceed total due");
                return;
            }

            // Validate against current cash balance for cash payments
            if (paymentMethod === "cash" && currentCashBalance !== null) {
                if (paymentAmount > currentCashBalance) {
                    toast.error(
                        `Insufficient cash balance. Available: ৳${currentCashBalance.toLocaleString()}`,
                    );
                    return;
                }
            }

            try {
                setProcessing(true);
                const authToken = localStorage.getItem("authToken");

                // Use correct API endpoint: POST /api/supplier/{id}/pay
                const response = await axios.post(
                    `/supplier/${supplierId}/pay`,
                    {
                        amount: paymentAmount,
                        payment_date: paymentDate,
                        payment_method: paymentMethod,
                        reference_number: referenceNumber || null,
                    },
                    {
                        headers: {
                            Authorization: `Bearer ${authToken}`,
                            Accept: "application/json",
                        },
                    },
                );

                if (response.data.status) {
                    toast.success(
                        response.data.message ||
                            "Payment processed successfully",
                    );
                    onPaymentSuccess();
                    onClose();
                } else {
                    toast.error(response.data.message || "Payment failed");
                }
            } catch (error: unknown) {
                const err = error as {
                    response?: { data?: { message?: string } };
                };
                console.error("Payment error:", error);
                toast.error(
                    err.response?.data?.message || "Failed to process payment",
                );
            } finally {
                setProcessing(false);
            }
        },
        [
            amount,
            paymentDate,
            paymentMethod,
            referenceNumber,
            supplierId,
            totalDue,
            currentCashBalance,
            onPaymentSuccess,
            onClose,
        ],
    );

    return (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full overflow-hidden">
                {/* Header */}
                <div className="border-b border-slate-100 bg-slate-50 px-5 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                            <CreditCard className="h-5 w-5 text-emerald-600" />
                        </div>
                        <div>
                            <h3 className="font-semibold text-slate-800">
                                Make Payment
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

                <form onSubmit={handleSubmit} className="p-5 space-y-4">
                    {/* Due Amount and Cash Balance Info */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="bg-red-50 rounded-xl p-3">
                            <span className="text-xs font-medium text-red-600 block mb-1">
                                Total Due
                            </span>
                            <span className="text-lg font-bold text-red-700">
                                ৳{totalDue.toLocaleString()}
                            </span>
                        </div>
                        <div className="bg-emerald-50 rounded-xl p-3">
                            <span className="text-xs font-medium text-emerald-600 block mb-1">
                                Available Cash
                            </span>
                            {loadingBalance ? (
                                <span className="text-lg font-bold text-emerald-700">
                                    Loading...
                                </span>
                            ) : (
                                <span className="text-lg font-bold text-emerald-700">
                                    ৳
                                    {currentCashBalance?.toLocaleString() ??
                                        "N/A"}
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Payment Amount */}
                    <div>
                        <label
                            htmlFor="amount"
                            className="block text-sm font-medium text-slate-700 mb-1.5"
                        >
                            Payment Amount *
                        </label>
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-medium">
                                ৳
                            </span>
                            <input
                                type="number"
                                id="amount"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                step="0.01"
                                min="0.01"
                                max={totalDue}
                                required
                                className="w-full pl-8 pr-4 py-2.5 bg-slate-100/80 border-0 rounded-xl focus:ring-2 focus:ring-red-500 text-slate-800 font-medium"
                                placeholder="0.00"
                            />
                        </div>
                        <p className="mt-1.5 text-xs text-slate-500">
                            Maximum: ৳{totalDue.toFixed(2)}
                        </p>
                    </div>

                    {/* Payment Date */}
                    <div>
                        <label
                            htmlFor="paymentDate"
                            className="block text-sm font-medium text-slate-700 mb-1.5"
                        >
                            Payment Date *
                        </label>
                        <input
                            type="date"
                            id="paymentDate"
                            value={paymentDate}
                            onChange={(e) => setPaymentDate(e.target.value)}
                            required
                            className="w-full px-4 py-2.5 bg-slate-100/80 border-0 rounded-xl focus:ring-2 focus:ring-red-500 text-slate-800 font-medium"
                        />
                    </div>

                    {/* Payment Method */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                            Payment Method *
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                            {PAYMENT_METHODS.map((method) => {
                                const Icon = method.icon;
                                const isDisabled = !method.enabled;
                                return (
                                    <button
                                        key={method.id}
                                        type="button"
                                        onClick={() =>
                                            method.enabled &&
                                            setPaymentMethod(method.id)
                                        }
                                        disabled={isDisabled}
                                        className={`flex flex-col items-center gap-1.5 p-3 rounded-xl transition-all relative ${
                                            paymentMethod === method.id
                                                ? "bg-red-50 border-2 border-red-500 text-red-600"
                                                : isDisabled
                                                  ? "bg-slate-50 border-2 border-transparent text-slate-400 cursor-not-allowed opacity-60"
                                                  : "bg-slate-100/80 border-2 border-transparent text-slate-600 hover:bg-slate-200"
                                        }`}
                                    >
                                        <Icon className="h-5 w-5" />
                                        <span className="text-xs font-medium">
                                            {method.label}
                                        </span>
                                        {isDisabled && (
                                            <span className="absolute -top-1 -right-1 bg-slate-400 text-white text-[8px] px-1 rounded">
                                                Soon
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Reference Number (optional) */}
                    {paymentMethod !== "cash" && (
                        <div>
                            <label
                                htmlFor="referenceNumber"
                                className="block text-sm font-medium text-slate-700 mb-1.5"
                            >
                                Reference Number
                            </label>
                            <input
                                type="text"
                                id="referenceNumber"
                                value={referenceNumber}
                                onChange={(e) =>
                                    setReferenceNumber(e.target.value)
                                }
                                className="w-full px-4 py-2.5 bg-slate-100/80 border-0 rounded-xl focus:ring-2 focus:ring-red-500 text-slate-800 font-medium"
                                placeholder="Transaction ID / Check No."
                            />
                        </div>
                    )}

                    {/* Info Alert */}
                    <div className="bg-blue-50 rounded-xl p-3 flex gap-3">
                        <AlertCircle className="h-4 w-4 text-blue-600 flex-shrink-0 mt-0.5" />
                        <div className="text-xs text-blue-800">
                            <p className="font-medium mb-0.5">
                                Payment Distribution
                            </p>
                            <p className="text-blue-700">
                                Applied to oldest unpaid purchases first (FIFO).
                            </p>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={processing}
                            className="flex-1 px-4 py-2.5 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-colors font-medium disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={processing}
                            className="flex-1 px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl hover:from-emerald-600 hover:to-emerald-700 shadow-md transition-all font-medium disabled:opacity-50"
                        >
                            {processing ? "Processing..." : "Pay Now"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
});

export default PaymentModal;
