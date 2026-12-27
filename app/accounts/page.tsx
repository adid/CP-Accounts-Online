"use client";

import React, { useState, useEffect } from "react";
import LayoutWrapper from "@/components/LayoutWrapper";
import axios from "@/lib/axios";
import {
    AccountsDashboard,
    MyAccount,
    Supplier,
    TransactionsResponse,
    Transaction,
} from "@/types/accounts";
import AccountsDashboardTab from "@/components/accounts/AccountsDashboardTab";
import SupplierDuesTab from "@/components/accounts/SupplierDuesTab";
import {
    Loader2,
    RefreshCw,
    LayoutDashboard,
    Users,
    Wallet,
    Building2,
    ArrowDownCircle,
    ArrowUpCircle,
    TrendingUp,
    TrendingDown,
    ChevronLeft,
    ChevronRight,
    FileText,
    DollarSign,
    CreditCard,
    Receipt,
    Banknote,
    ArrowRightLeft,
} from "lucide-react";

type TabType = "dashboard" | "ledger" | "supplier-dues";

export default function AccountsPage() {
    const [activeTab, setActiveTab] = useState<TabType>("dashboard");
    const [loading, setLoading] = useState(true);
    const [myAccount, setMyAccount] = useState<MyAccount | null>(null);
    const [dashboard, setDashboard] = useState<AccountsDashboard | null>(null);
    const [supplierDues, setSupplierDues] = useState<Supplier[]>([]);
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [transactions, setTransactions] =
        useState<TransactionsResponse | null>(null);
    const [selectedMonth, setSelectedMonth] = useState(
        new Date().toISOString().slice(0, 7),
    );
    const [ledgerView, setLedgerView] = useState<
        "all" | "inbound" | "outbound"
    >("all");
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        fetchAllData();
    }, []);

    useEffect(() => {
        if (activeTab === "ledger") {
            fetchTransactions();
        }
    }, [activeTab, selectedMonth]);

    const fetchAllData = async () => {
        try {
            setLoading(true);
            await Promise.all([
                fetchMyAccount(),
                fetchDashboard(),
                fetchSupplierDues(),
                fetchSuppliers(),
            ]);
        } catch (err: any) {
            console.error("Failed to fetch data:", err);
            setError("Failed to load accounts data");
        } finally {
            setLoading(false);
        }
    };

    const fetchMyAccount = async () => {
        try {
            const response = await axios.get("/accounts/my-account");
            setMyAccount(response.data);
        } catch (err) {
            console.error("Failed to fetch my account:", err);
        }
    };

    const fetchDashboard = async () => {
        try {
            const response = await axios.get("/accounts/dashboard");
            setDashboard(response.data);
        } catch (err) {
            console.error("Failed to fetch dashboard:", err);
        }
    };

    const fetchSupplierDues = async () => {
        try {
            const response = await axios.get("/accounts/supplier-dues");
            setSupplierDues(response.data);
        } catch (err) {
            console.error("Failed to fetch supplier dues:", err);
        }
    };

    const fetchSuppliers = async () => {
        try {
            const response = await axios.get("/accounts/suppliers");
            setSuppliers(response.data);
        } catch (err) {
            console.error("Failed to fetch suppliers:", err);
        }
    };

    const fetchTransactions = async () => {
        try {
            const response = await axios.get("/accounts/transactions", {
                params: { month: selectedMonth },
            });
            setTransactions(response.data);
        } catch (err) {
            console.error("Failed to fetch transactions:", err);
        }
    };

    const refreshData = () => {
        fetchAllData();
        if (activeTab === "ledger") {
            fetchTransactions();
        }
    };

    const handleMonthChange = (direction: "prev" | "next") => {
        const date = new Date(selectedMonth + "-01");
        if (direction === "prev") {
            date.setMonth(date.getMonth() - 1);
        } else {
            date.setMonth(date.getMonth() + 1);
        }
        setSelectedMonth(date.toISOString().slice(0, 7));
    };

    const formatMonthYear = (monthStr: string) => {
        const date = new Date(monthStr + "-01");
        return date.toLocaleDateString("en-IN", {
            month: "long",
            year: "numeric",
        });
    };

    const getTransactionIcon = (type: string) => {
        switch (type) {
            case "sales":
                return <Receipt className="h-4 w-4" />;
            case "due_bill":
                return <FileText className="h-4 w-4" />;
            case "supplier_payment":
                return <Users className="h-4 w-4" />;
            case "expense":
            case "discount":
            case "payment":
            case "due":
                return <CreditCard className="h-4 w-4" />;
            case "bank_deposit":
            case "bank_withdrawal":
                return <Building2 className="h-4 w-4" />;
            default:
                return <DollarSign className="h-4 w-4" />;
        }
    };

    const tabs = [
        {
            id: "dashboard" as TabType,
            label: "Dashboard",
            icon: LayoutDashboard,
        },
        {
            id: "ledger" as TabType,
            label: "Transactions",
            icon: ArrowRightLeft,
        },
        { id: "supplier-dues" as TabType, label: "Supplier Dues", icon: Users },
    ];

    if (loading) {
        return (
            <LayoutWrapper>
                <div className="flex flex-col items-center justify-center h-96 gap-4">
                    <div className="relative">
                        <div className="absolute inset-0 bg-red-500/20 rounded-full blur-xl animate-pulse" />
                        <Loader2 className="h-12 w-12 animate-spin text-red-600 relative" />
                    </div>
                    <p className="text-slate-600 font-medium">
                        Loading accounts...
                    </p>
                </div>
            </LayoutWrapper>
        );
    }

    // Combine all transactions for the ledger view
    const allTransactions: Transaction[] = transactions
        ? [
              ...transactions.inbounds.sales,
              ...transactions.inbounds.credits,
              ...transactions.inbounds.bank_withdrawals,
              ...transactions.outbounds.supplier_payments,
              ...transactions.outbounds.debits,
              ...transactions.outbounds.bank_deposits,
          ].sort(
              (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
          )
        : [];

    const filteredTransactions =
        ledgerView === "all"
            ? allTransactions
            : allTransactions.filter((t) => t.category === ledgerView);

    return (
        <LayoutWrapper>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">
                            Accounts Management
                        </h1>
                        <p className="text-slate-500 text-sm mt-1">
                            Track cash flow, transactions, and supplier payments
                        </p>
                    </div>
                    <button
                        onClick={refreshData}
                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-red-500 to-red-600 rounded-xl hover:from-red-600 hover:to-red-700 shadow-md transition-all"
                    >
                        <RefreshCw className="h-4 w-4" />
                        Refresh
                    </button>
                </div>

                {error && (
                    <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3">
                        <div className="p-2 bg-red-100 rounded-lg">
                            <TrendingDown className="h-5 w-5 text-red-500" />
                        </div>
                        <span className="text-red-700 text-sm">{error}</span>
                    </div>
                )}

                {/* Tab Navigation */}
                <div className="bg-white rounded-xl border border-slate-200 p-1.5 shadow-sm">
                    <div className="flex flex-wrap gap-1">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex-1 min-w-[120px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                                    activeTab === tab.id
                                        ? "bg-gradient-to-r from-red-500 to-red-600 text-white shadow-md"
                                        : "text-slate-600 hover:bg-slate-100"
                                }`}
                            >
                                <tab.icon className="h-4 w-4" />
                                <span className="hidden sm:inline">
                                    {tab.label}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Tab Content */}
                {activeTab === "dashboard" && (
                    <AccountsDashboardTab
                        dashboard={dashboard}
                        myAccount={myAccount}
                        onRefresh={refreshData}
                    />
                )}

                {activeTab === "ledger" && (
                    <div className="space-y-6">
                        {/* Month Selector & Summary */}
                        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                            {/* Month Selector */}
                            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                                <div className="flex items-center justify-between">
                                    <button
                                        onClick={() =>
                                            handleMonthChange("prev")
                                        }
                                        className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                                    >
                                        <ChevronLeft className="h-5 w-5 text-slate-600" />
                                    </button>
                                    <div className="text-center">
                                        <p className="text-xs text-slate-500 uppercase tracking-wider">
                                            Viewing
                                        </p>
                                        <p className="font-semibold text-slate-800">
                                            {formatMonthYear(selectedMonth)}
                                        </p>
                                    </div>
                                    <button
                                        onClick={() =>
                                            handleMonthChange("next")
                                        }
                                        className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                                    >
                                        <ChevronRight className="h-5 w-5 text-slate-600" />
                                    </button>
                                </div>
                            </div>

                            {/* Total Inbound */}
                            <div className="bg-gradient-to-br from-emerald-50 to-green-50 rounded-xl border border-emerald-200 p-4 shadow-sm">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-emerald-100 rounded-lg">
                                        <ArrowDownCircle className="h-5 w-5 text-emerald-600" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-600 uppercase tracking-wider">
                                            Total Inbound
                                        </p>
                                        <p className="text-xl font-bold text-emerald-600">
                                            ৳
                                            {(
                                                transactions?.summary
                                                    .total_inbound || 0
                                            ).toLocaleString()}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Total Outbound */}
                            <div className="bg-gradient-to-br from-red-50 to-rose-50 rounded-xl border border-red-200 p-4 shadow-sm">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-red-100 rounded-lg">
                                        <ArrowUpCircle className="h-5 w-5 text-red-600" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-600 uppercase tracking-wider">
                                            Total Outbound
                                        </p>
                                        <p className="text-xl font-bold text-red-600">
                                            ৳
                                            {(
                                                transactions?.summary
                                                    .total_outbound || 0
                                            ).toLocaleString()}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Net Flow */}
                            <div className="bg-gradient-to-br from-amber-50 to-yellow-50 rounded-xl border border-amber-200 p-4 shadow-sm">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-amber-100 rounded-lg">
                                        {(transactions?.summary.net_flow ||
                                            0) >= 0 ? (
                                            <TrendingUp className="h-5 w-5 text-amber-600" />
                                        ) : (
                                            <TrendingDown className="h-5 w-5 text-amber-600" />
                                        )}
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-600 uppercase tracking-wider">
                                            Net Cash Flow
                                        </p>
                                        <p
                                            className={`text-xl font-bold ${
                                                (transactions?.summary
                                                    .net_flow || 0) >= 0
                                                    ? "text-emerald-600"
                                                    : "text-red-600"
                                            }`}
                                        >
                                            ৳
                                            {Math.abs(
                                                transactions?.summary
                                                    .net_flow || 0,
                                            ).toLocaleString()}
                                            {(transactions?.summary.net_flow ||
                                                0) < 0 && " (Deficit)"}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Filter Buttons */}
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-slate-600 font-medium">
                                Filter:
                            </span>
                            <button
                                onClick={() => setLedgerView("all")}
                                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                                    ledgerView === "all"
                                        ? "bg-slate-800 text-white"
                                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                }`}
                            >
                                All Transactions
                            </button>
                            <button
                                onClick={() => setLedgerView("inbound")}
                                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                                    ledgerView === "inbound"
                                        ? "bg-emerald-600 text-white"
                                        : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                }`}
                            >
                                <span className="flex items-center gap-2">
                                    <ArrowDownCircle className="h-4 w-4" />
                                    Inbound
                                </span>
                            </button>
                            <button
                                onClick={() => setLedgerView("outbound")}
                                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                                    ledgerView === "outbound"
                                        ? "bg-red-600 text-white"
                                        : "bg-red-50 text-red-700 hover:bg-red-100"
                                }`}
                            >
                                <span className="flex items-center gap-2">
                                    <ArrowUpCircle className="h-4 w-4" />
                                    Outbound
                                </span>
                            </button>
                        </div>

                        {/* Inbound/Outbound Breakdown */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Inbound Section */}
                            {(ledgerView === "all" ||
                                ledgerView === "inbound") && (
                                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                                    <div className="bg-gradient-to-r from-emerald-500 to-green-600 px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <ArrowDownCircle className="h-6 w-6 text-white" />
                                            <div>
                                                <h3 className="font-semibold text-white">
                                                    Inbound (Money In)
                                                </h3>
                                                <p className="text-emerald-100 text-sm">
                                                    Sales, Credits, Bank
                                                    Withdrawals
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                                        {/* Sales */}
                                        {transactions?.inbounds.sales.map(
                                            (tx) => (
                                                <div
                                                    key={tx.id}
                                                    className="p-4 hover:bg-slate-50 transition-colors"
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-3">
                                                            <div className="p-2 bg-emerald-100 rounded-lg">
                                                                {getTransactionIcon(
                                                                    tx.type,
                                                                )}
                                                            </div>
                                                            <div>
                                                                <p className="font-medium text-slate-800">
                                                                    {
                                                                        tx.description
                                                                    }
                                                                </p>
                                                                <p className="text-xs text-slate-500">
                                                                    {new Date(
                                                                        tx.date,
                                                                    ).toLocaleDateString(
                                                                        "en-IN",
                                                                        {
                                                                            day: "numeric",
                                                                            month: "short",
                                                                            year: "numeric",
                                                                        },
                                                                    )}{" "}
                                                                    •{" "}
                                                                    {
                                                                        tx.reference
                                                                    }
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <span className="font-semibold text-emerald-600">
                                                            +৳
                                                            {tx.amount.toLocaleString()}
                                                        </span>
                                                    </div>
                                                </div>
                                            ),
                                        )}
                                        {/* Credits */}
                                        {transactions?.inbounds.credits.map(
                                            (tx) => (
                                                <div
                                                    key={tx.id}
                                                    className="p-4 hover:bg-slate-50 transition-colors"
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-3">
                                                            <div className="p-2 bg-blue-100 rounded-lg">
                                                                {getTransactionIcon(
                                                                    tx.type,
                                                                )}
                                                            </div>
                                                            <div>
                                                                <p className="font-medium text-slate-800">
                                                                    {
                                                                        tx.description
                                                                    }
                                                                </p>
                                                                <p className="text-xs text-slate-500">
                                                                    {new Date(
                                                                        tx.date,
                                                                    ).toLocaleDateString(
                                                                        "en-IN",
                                                                        {
                                                                            day: "numeric",
                                                                            month: "short",
                                                                            year: "numeric",
                                                                        },
                                                                    )}{" "}
                                                                    • Credit
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <span className="font-semibold text-emerald-600">
                                                            +৳
                                                            {tx.amount.toLocaleString()}
                                                        </span>
                                                    </div>
                                                </div>
                                            ),
                                        )}
                                        {/* Bank Withdrawals */}
                                        {transactions?.inbounds.bank_withdrawals.map(
                                            (tx) => (
                                                <div
                                                    key={tx.id}
                                                    className="p-4 hover:bg-slate-50 transition-colors"
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-3">
                                                            <div className="p-2 bg-purple-100 rounded-lg">
                                                                <Building2 className="h-4 w-4 text-purple-600" />
                                                            </div>
                                                            <div>
                                                                <p className="font-medium text-slate-800">
                                                                    {
                                                                        tx.description
                                                                    }
                                                                </p>
                                                                <p className="text-xs text-slate-500">
                                                                    {new Date(
                                                                        tx.date,
                                                                    ).toLocaleDateString(
                                                                        "en-IN",
                                                                        {
                                                                            day: "numeric",
                                                                            month: "short",
                                                                            year: "numeric",
                                                                        },
                                                                    )}{" "}
                                                                    •{" "}
                                                                    {
                                                                        tx.reference
                                                                    }
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <span className="font-semibold text-emerald-600">
                                                            +৳
                                                            {tx.amount.toLocaleString()}
                                                        </span>
                                                    </div>
                                                </div>
                                            ),
                                        )}
                                        {transactions &&
                                            transactions.inbounds.sales
                                                .length === 0 &&
                                            transactions.inbounds.credits
                                                .length === 0 &&
                                            transactions.inbounds
                                                .bank_withdrawals.length ===
                                                0 && (
                                                <div className="p-8 text-center text-slate-500">
                                                    <Banknote className="h-12 w-12 mx-auto text-slate-300 mb-2" />
                                                    <p>
                                                        No inbound transactions
                                                        for this month
                                                    </p>
                                                </div>
                                            )}
                                    </div>
                                </div>
                            )}

                            {/* Outbound Section */}
                            {(ledgerView === "all" ||
                                ledgerView === "outbound") && (
                                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                                    <div className="bg-gradient-to-r from-red-500 to-rose-600 px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <ArrowUpCircle className="h-6 w-6 text-white" />
                                            <div>
                                                <h3 className="font-semibold text-white">
                                                    Outbound (Money Out)
                                                </h3>
                                                <p className="text-red-100 text-sm">
                                                    Supplier Payments, Debits,
                                                    Bank Deposits
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                                        {/* Supplier Payments */}
                                        {transactions?.outbounds.supplier_payments.map(
                                            (tx) => (
                                                <div
                                                    key={tx.id}
                                                    className="p-4 hover:bg-slate-50 transition-colors"
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-3">
                                                            <div className="p-2 bg-red-100 rounded-lg">
                                                                <Users className="h-4 w-4 text-red-600" />
                                                            </div>
                                                            <div>
                                                                <p className="font-medium text-slate-800">
                                                                    {
                                                                        tx.description
                                                                    }
                                                                </p>
                                                                <p className="text-xs text-slate-500">
                                                                    {new Date(
                                                                        tx.date,
                                                                    ).toLocaleDateString(
                                                                        "en-IN",
                                                                        {
                                                                            day: "numeric",
                                                                            month: "short",
                                                                            year: "numeric",
                                                                        },
                                                                    )}{" "}
                                                                    •{" "}
                                                                    {tx.payment_method
                                                                        ?.replace(
                                                                            "_",
                                                                            " ",
                                                                        )
                                                                        .toUpperCase()}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <span className="font-semibold text-red-600">
                                                            -৳
                                                            {tx.amount.toLocaleString()}
                                                        </span>
                                                    </div>
                                                </div>
                                            ),
                                        )}
                                        {/* Debits */}
                                        {transactions?.outbounds.debits.map(
                                            (tx) => (
                                                <div
                                                    key={tx.id}
                                                    className="p-4 hover:bg-slate-50 transition-colors"
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-3">
                                                            <div className="p-2 bg-orange-100 rounded-lg">
                                                                {getTransactionIcon(
                                                                    tx.type,
                                                                )}
                                                            </div>
                                                            <div>
                                                                <p className="font-medium text-slate-800">
                                                                    {
                                                                        tx.description
                                                                    }
                                                                </p>
                                                                <p className="text-xs text-slate-500">
                                                                    {new Date(
                                                                        tx.date,
                                                                    ).toLocaleDateString(
                                                                        "en-IN",
                                                                        {
                                                                            day: "numeric",
                                                                            month: "short",
                                                                            year: "numeric",
                                                                        },
                                                                    )}{" "}
                                                                    • Debit
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <span className="font-semibold text-red-600">
                                                            -৳
                                                            {tx.amount.toLocaleString()}
                                                        </span>
                                                    </div>
                                                </div>
                                            ),
                                        )}
                                        {/* Bank Deposits */}
                                        {transactions?.outbounds.bank_deposits.map(
                                            (tx) => (
                                                <div
                                                    key={tx.id}
                                                    className="p-4 hover:bg-slate-50 transition-colors"
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-3">
                                                            <div className="p-2 bg-purple-100 rounded-lg">
                                                                <Building2 className="h-4 w-4 text-purple-600" />
                                                            </div>
                                                            <div>
                                                                <p className="font-medium text-slate-800">
                                                                    {
                                                                        tx.description
                                                                    }
                                                                </p>
                                                                <p className="text-xs text-slate-500">
                                                                    {new Date(
                                                                        tx.date,
                                                                    ).toLocaleDateString(
                                                                        "en-IN",
                                                                        {
                                                                            day: "numeric",
                                                                            month: "short",
                                                                            year: "numeric",
                                                                        },
                                                                    )}{" "}
                                                                    •{" "}
                                                                    {
                                                                        tx.reference
                                                                    }
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <span className="font-semibold text-red-600">
                                                            -৳
                                                            {tx.amount.toLocaleString()}
                                                        </span>
                                                    </div>
                                                </div>
                                            ),
                                        )}
                                        {transactions &&
                                            transactions.outbounds
                                                .supplier_payments.length ===
                                                0 &&
                                            transactions.outbounds.debits
                                                .length === 0 &&
                                            transactions.outbounds.bank_deposits
                                                .length === 0 && (
                                                <div className="p-8 text-center text-slate-500">
                                                    <Banknote className="h-12 w-12 mx-auto text-slate-300 mb-2" />
                                                    <p>
                                                        No outbound transactions
                                                        for this month
                                                    </p>
                                                </div>
                                            )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {activeTab === "supplier-dues" && (
                    <SupplierDuesTab
                        supplierDues={supplierDues}
                        suppliers={suppliers}
                        onRefresh={refreshData}
                        onAccountUpdate={fetchMyAccount}
                    />
                )}
            </div>
        </LayoutWrapper>
    );
}
