"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AccountsDashboard, MyAccount } from "@/types/accounts";
import { DollarSign, Users, Wallet, Building2, Plus, X } from "lucide-react";
import axios from "@/lib/axios";
import toast from "react-hot-toast";

interface Props {
    dashboard: AccountsDashboard | null;
    myAccount: MyAccount | null;
    onRefresh: () => void;
}

export default function AccountsDashboardTab({
    dashboard,
    myAccount,
    onRefresh,
}: Props) {
    const [showTransactionModal, setShowTransactionModal] = useState<
        "cash" | "bank" | null
    >(null);
    const [transactionForm, setTransactionForm] = useState({
        type: "Debit" as "Debit" | "Credit" | "Withdraw",
        title: "",
        amount: "",
        reference_number: "",
        notes: "",
    });
    const [submittingTransaction, setSubmittingTransaction] = useState(false);

    const handleTransactionSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!transactionForm.title.trim()) {
            toast.error("Please enter a title");
            return;
        }
        if (
            !transactionForm.amount ||
            parseFloat(transactionForm.amount) <= 0
        ) {
            toast.error("Please enter a valid amount");
            return;
        }

        try {
            setSubmittingTransaction(true);
            const response = await axios.post("/accounts/bank-transactions", {
                type: transactionForm.type,
                source:
                    showTransactionModal === "cash" ? "cash" : "bank_account",
                title: transactionForm.title,
                amount: parseFloat(transactionForm.amount),
                transaction_date: new Date().toISOString().split("T")[0],
                reference_number: transactionForm.reference_number || null,
                notes: transactionForm.notes || null,
            });

            if (response.data) {
                toast.success("Transaction recorded successfully");
                setShowTransactionModal(null);
                setTransactionForm({
                    type: "Debit",
                    title: "",
                    amount: "",
                    reference_number: "",
                    notes: "",
                });
                onRefresh();
            }
        } catch (error: any) {
            toast.error(
                error.response?.data?.message || "Failed to record transaction",
            );
        } finally {
            setSubmittingTransaction(false);
        }
    };

    if (!dashboard || !myAccount) {
        return <div>Loading...</div>;
    }

    return (
        <div className="space-y-6">
            {/* Balance Cards with Action Buttons */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Cash Balance Card */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <div className="p-3 bg-emerald-100 rounded-xl">
                                <Wallet className="h-6 w-6 text-emerald-600" />
                            </div>
                            <div>
                                <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">
                                    Cash Balance
                                </p>
                                <p className="text-2xl font-bold text-emerald-600">
                                    ৳
                                    {myAccount.current_cash_balance.toLocaleString()}
                                </p>
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={() => setShowTransactionModal("cash")}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl font-medium hover:from-emerald-600 hover:to-emerald-700 transition-all shadow-sm"
                    >
                        <Plus className="h-4 w-4" />
                        Make Cash Transaction
                    </button>
                </div>

                {/* Bank Balance Card */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <div className="p-3 bg-indigo-100 rounded-xl">
                                <Building2 className="h-6 w-6 text-indigo-600" />
                            </div>
                            <div>
                                <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">
                                    Bank Balance
                                </p>
                                <p className="text-2xl font-bold text-indigo-600">
                                    ৳
                                    {(
                                        dashboard.bank_balance || 0
                                    ).toLocaleString()}
                                </p>
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={() => setShowTransactionModal("bank")}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-indigo-500 to-indigo-600 text-white rounded-xl font-medium hover:from-indigo-600 hover:to-indigo-700 transition-all shadow-sm"
                    >
                        <Plus className="h-4 w-4" />
                        Make Bank Transaction
                    </button>
                </div>

                {/* Supplier Dues Card */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <div className="p-3 bg-amber-100 rounded-xl">
                                <Users className="h-6 w-6 text-amber-600" />
                            </div>
                            <div>
                                <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">
                                    Total Supplier Dues
                                </p>
                                <p className="text-2xl font-bold text-amber-600">
                                    ৳
                                    {dashboard.total_supplier_dues.toLocaleString()}
                                </p>
                            </div>
                        </div>
                    </div>
                    <Link
                        href="/purchase"
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 text-white rounded-xl font-medium hover:from-amber-600 hover:to-amber-700 transition-all shadow-sm"
                    >
                        <DollarSign className="h-4 w-4" />
                        Pay Due
                    </Link>
                </div>
            </div>

            {/* Additional Info Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-100 rounded-lg">
                            <Users className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                            <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">
                                Suppliers with Dues
                            </p>
                            <p className="text-xl font-bold text-blue-600">
                                {dashboard.suppliers_with_dues}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-purple-100 rounded-lg">
                            <DollarSign className="h-5 w-5 text-purple-600" />
                        </div>
                        <div>
                            <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">
                                Business
                            </p>
                            <p className="text-xl font-bold text-purple-600">
                                {myAccount.business_name || "CP Five Star"}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-slate-900 mb-4">
                        Recent Supplier Payments
                    </h3>
                    <div className="space-y-3">
                        {dashboard.recent_payments.length === 0 ? (
                            <p className="text-slate-600 text-sm">
                                No recent payments
                            </p>
                        ) : (
                            dashboard.recent_payments
                                .slice(0, 5)
                                .map((payment) => (
                                    <div
                                        key={payment.id}
                                        className="flex justify-between items-center p-3 bg-slate-50 rounded-lg"
                                    >
                                        <div>
                                            <p className="font-medium text-slate-900">
                                                {payment.supplier?.name ||
                                                    "Unknown Supplier"}
                                            </p>
                                            <p className="text-sm text-slate-600">
                                                {new Date(
                                                    payment.payment_date,
                                                ).toLocaleDateString()}
                                            </p>
                                        </div>
                                        <p className="font-semibold text-green-600">
                                            ৳{payment.amount.toLocaleString()}
                                        </p>
                                    </div>
                                ))
                        )}
                    </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-slate-900 mb-4">
                        Recent Transactions
                    </h3>
                    <div className="space-y-3">
                        {dashboard.recent_bank_transactions.length === 0 ? (
                            <p className="text-slate-600 text-sm">
                                No recent transactions
                            </p>
                        ) : (
                            dashboard.recent_bank_transactions
                                .slice(0, 5)
                                .map((transaction) => (
                                    <div
                                        key={transaction.id}
                                        className="flex justify-between items-center p-3 bg-slate-50 rounded-lg"
                                    >
                                        <div>
                                            <p className="font-medium text-slate-900">
                                                {transaction.title ||
                                                    transaction.type}
                                            </p>
                                            <p className="text-sm text-slate-600">
                                                {transaction.source === "cash"
                                                    ? "Cash"
                                                    : "Bank"}{" "}
                                                •{" "}
                                                {new Date(
                                                    transaction.transaction_date,
                                                ).toLocaleDateString()}
                                            </p>
                                        </div>
                                        <p
                                            className={`font-semibold ${
                                                transaction.type === "Debit"
                                                    ? "text-green-600"
                                                    : "text-red-600"
                                            }`}
                                        >
                                            {transaction.type === "Debit"
                                                ? "+"
                                                : "-"}
                                            ৳
                                            {transaction.amount.toLocaleString()}
                                        </p>
                                    </div>
                                ))
                        )}
                    </div>
                </div>
            </div>

            {/* Transaction Modal */}
            {showTransactionModal && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl max-w-md w-full overflow-hidden">
                        {/* Header */}
                        <div
                            className={`border-b border-slate-100 px-5 py-4 flex items-center justify-between ${
                                showTransactionModal === "cash"
                                    ? "bg-emerald-50"
                                    : "bg-indigo-50"
                            }`}
                        >
                            <div className="flex items-center gap-3">
                                <div
                                    className={`h-10 w-10 rounded-lg flex items-center justify-center ${
                                        showTransactionModal === "cash"
                                            ? "bg-emerald-100"
                                            : "bg-indigo-100"
                                    }`}
                                >
                                    {showTransactionModal === "cash" ? (
                                        <Wallet className="h-5 w-5 text-emerald-600" />
                                    ) : (
                                        <Building2 className="h-5 w-5 text-indigo-600" />
                                    )}
                                </div>
                                <div>
                                    <h3 className="font-semibold text-slate-800">
                                        {showTransactionModal === "cash"
                                            ? "Cash"
                                            : "Bank"}{" "}
                                        Transaction
                                    </h3>
                                    <p className="text-sm text-slate-500">
                                        Record a new transaction
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => {
                                    setShowTransactionModal(null);
                                    setTransactionForm({
                                        type: "Debit",
                                        title: "",
                                        amount: "",
                                        reference_number: "",
                                        notes: "",
                                    });
                                }}
                                className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-200 transition-colors"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form
                            onSubmit={handleTransactionSubmit}
                            className="p-5 space-y-4"
                        >
                            {/* Current Balance Info */}
                            <div
                                className={`rounded-xl p-4 ${
                                    showTransactionModal === "cash"
                                        ? "bg-emerald-50"
                                        : "bg-indigo-50"
                                }`}
                            >
                                <div className="flex justify-between items-center">
                                    <span
                                        className={`text-sm font-medium ${
                                            showTransactionModal === "cash"
                                                ? "text-emerald-700"
                                                : "text-indigo-700"
                                        }`}
                                    >
                                        Current Balance:
                                    </span>
                                    <span
                                        className={`text-xl font-bold ${
                                            showTransactionModal === "cash"
                                                ? "text-emerald-600"
                                                : "text-indigo-600"
                                        }`}
                                    >
                                        ৳
                                        {showTransactionModal === "cash"
                                            ? myAccount.current_cash_balance.toLocaleString()
                                            : (
                                                  dashboard.bank_balance || 0
                                              ).toLocaleString()}
                                    </span>
                                </div>
                            </div>

                            {/* Transaction Type */}
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                    Transaction Type *
                                </label>
                                <div className="grid grid-cols-3 gap-2">
                                    {(
                                        ["Debit", "Credit", "Withdraw"] as const
                                    ).map((type) => (
                                        <button
                                            key={type}
                                            type="button"
                                            onClick={() =>
                                                setTransactionForm((prev) => ({
                                                    ...prev,
                                                    type,
                                                }))
                                            }
                                            className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                                                transactionForm.type === type
                                                    ? showTransactionModal ===
                                                      "cash"
                                                        ? "bg-emerald-500 text-white"
                                                        : "bg-indigo-500 text-white"
                                                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                            }`}
                                        >
                                            {type}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Title */}
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                    Title *
                                </label>
                                <input
                                    type="text"
                                    value={transactionForm.title}
                                    onChange={(e) =>
                                        setTransactionForm((prev) => ({
                                            ...prev,
                                            title: e.target.value,
                                        }))
                                    }
                                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                                    placeholder="e.g., Salary, Purchase, etc."
                                    required
                                />
                            </div>

                            {/* Amount */}
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                    Amount *
                                </label>
                                <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-medium">
                                        ৳
                                    </span>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={transactionForm.amount}
                                        onChange={(e) =>
                                            setTransactionForm((prev) => ({
                                                ...prev,
                                                amount: e.target.value,
                                            }))
                                        }
                                        className="w-full pl-8 pr-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-lg font-semibold"
                                        placeholder="0.00"
                                        required
                                    />
                                </div>
                            </div>

                            {/* Reference Number */}
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                    Reference Number
                                </label>
                                <input
                                    type="text"
                                    value={transactionForm.reference_number}
                                    onChange={(e) =>
                                        setTransactionForm((prev) => ({
                                            ...prev,
                                            reference_number: e.target.value,
                                        }))
                                    }
                                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                                    placeholder="Optional reference"
                                />
                            </div>

                            {/* Notes */}
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                    Notes
                                </label>
                                <textarea
                                    value={transactionForm.notes}
                                    onChange={(e) =>
                                        setTransactionForm((prev) => ({
                                            ...prev,
                                            notes: e.target.value,
                                        }))
                                    }
                                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none"
                                    rows={2}
                                    placeholder="Optional notes"
                                />
                            </div>

                            {/* Actions */}
                            <div className="flex gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowTransactionModal(null);
                                        setTransactionForm({
                                            type: "Debit",
                                            title: "",
                                            amount: "",
                                            reference_number: "",
                                            notes: "",
                                        });
                                    }}
                                    className="flex-1 px-4 py-2.5 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 transition-colors font-medium"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submittingTransaction}
                                    className={`flex-1 px-4 py-2.5 text-white rounded-xl font-medium shadow-md transition-all disabled:opacity-50 ${
                                        showTransactionModal === "cash"
                                            ? "bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700"
                                            : "bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700"
                                    }`}
                                >
                                    {submittingTransaction
                                        ? "Recording..."
                                        : "Record Transaction"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
