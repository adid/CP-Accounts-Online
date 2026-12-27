"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import LayoutWrapper from "@/components/LayoutWrapper";
import axios from "@/lib/axios";
import {
    ArrowLeft,
    Save,
    Loader2,
    Calendar,
    Plus,
    X,
    Package,
} from "lucide-react";
import { Toaster, toast } from "react-hot-toast";
import { SalesAdjustment, InventoryItem } from "@/types/sales";

function AddSalesRecordContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const dateParam = searchParams.get("date");

    const [date, setDate] = useState(dateParam || "");
    const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Form state
    const [openingCash, setOpeningCash] = useState(0);
    const [closingCash, setClosingCash] = useState(0);
    const [salesItems, setSalesItems] = useState<
        {
            product_id: number;
            product_name: string;
            quantity_sold: number;
            price_per_unit: number;
            revenue: number;
        }[]
    >([]);
    const [adjustments, setAdjustments] = useState<
        {
            id: string;
            type: SalesAdjustment["type"];
            transactionType: "credit" | "debit";
            description: string;
            amount: number;
        }[]
    >([]);
    const [notes, setNotes] = useState("");

    // Validate date is in the past
    const today = new Date().toISOString().split("T")[0];
    const isValidDate = dateParam && dateParam < today;

    useEffect(() => {
        if (!isValidDate) {
            toast.error("Can only add records for past dates");
            router.push("/sales");
            return;
        }
        fetchInventory();
        fetchPreviousDayClosingCash();
    }, [dateParam, isValidDate]);

    const fetchInventory = async () => {
        try {
            const response = await axios.get("/inventory");
            if (response.data?.data && Array.isArray(response.data.data)) {
                const transformed: InventoryItem[] = response.data.data.map(
                    (item: any) => ({
                        id: item.product_id.toString(),
                        name: item.product_name,
                        category: item.category,
                        current_stock: item.current_stock,
                        unit: item.unit,
                        price_per_unit: item.selling_price,
                    })
                );
                setInventoryItems(transformed);
            }
        } catch (err) {
            console.error("Failed to fetch inventory:", err);
            toast.error("Failed to load inventory");
        } finally {
            setLoading(false);
        }
    };

    const fetchPreviousDayClosingCash = async () => {
        try {
            // Get the previous day's closing cash as opening cash
            const response = await axios.get("/accounts/my-account");
            if (response.data?.current_cash_balance !== undefined) {
                setOpeningCash(
                    parseFloat(response.data.current_cash_balance) || 0
                );
            }
        } catch (err) {
            console.error("Failed to fetch cash balance:", err);
        }
    };

    // Calculate totals
    const totalSales = salesItems.reduce((sum, item) => sum + item.revenue, 0);
    const totalCredits = adjustments
        .filter((a) => a.transactionType === "credit")
        .reduce((sum, a) => sum + a.amount, 0);
    const totalDebits = adjustments
        .filter((a) => a.transactionType === "debit")
        .reduce((sum, a) => sum + a.amount, 0);
    const calculatedClosingCash =
        openingCash + totalSales + totalCredits - totalDebits;

    const handleAddSalesItem = () => {
        if (inventoryItems.length === 0) return;
        const firstItem = inventoryItems[0];
        setSalesItems((prev) => [
            ...prev,
            {
                product_id: Number(firstItem.id),
                product_name: firstItem.name,
                quantity_sold: 0,
                price_per_unit: firstItem.price_per_unit,
                revenue: 0,
            },
        ]);
    };

    const handleUpdateSalesItem = (
        index: number,
        field: string,
        value: any
    ) => {
        setSalesItems((prev) => {
            const updated = [...prev];
            if (field === "product_id") {
                const product = inventoryItems.find(
                    (p) => Number(p.id) === value
                );
                if (product) {
                    updated[index] = {
                        ...updated[index],
                        product_id: value,
                        product_name: product.name,
                        price_per_unit: product.price_per_unit,
                        revenue:
                            updated[index].quantity_sold *
                            product.price_per_unit,
                    };
                }
            } else {
                updated[index] = { ...updated[index], [field]: value };
                if (field === "quantity_sold" || field === "price_per_unit") {
                    updated[index].revenue =
                        updated[index].quantity_sold *
                        updated[index].price_per_unit;
                }
            }
            return updated;
        });
    };

    const handleRemoveSalesItem = (index: number) => {
        setSalesItems((prev) => prev.filter((_, i) => i !== index));
    };

    const handleAddAdjustment = () => {
        setAdjustments((prev) => [
            ...prev,
            {
                id: Date.now().toString(),
                type: "expense",
                transactionType: "debit",
                description: "",
                amount: 0,
            },
        ]);
    };

    const handleUpdateAdjustment = (
        index: number,
        field: string,
        value: any,
        extraUpdates?: any
    ) => {
        setAdjustments((prev) => {
            const updated = [...prev];
            updated[index] = {
                ...updated[index],
                [field]: value,
                ...extraUpdates,
            };
            return updated;
        });
    };

    const handleRemoveAdjustment = (index: number) => {
        setAdjustments((prev) => prev.filter((_, i) => i !== index));
    };

    const handleSave = async () => {
        try {
            setSaving(true);

            const requestData = {
                date: date,
                opening_cash: openingCash,
                closing_cash: closingCash,
                sales_items: salesItems.map((item) => ({
                    product_id: item.product_id,
                    quantity_sold: item.quantity_sold,
                    price_per_unit: item.price_per_unit,
                    revenue: item.revenue,
                })),
                total_sales: totalSales,
                adjustments: adjustments.map((a) => {
                    const transactionType =
                        a.transactionType === "credit" ? "in" : "out";
                    let type = a.type;
                    if (type === "due_bill" && transactionType === "out") {
                        type = "expense";
                    }
                    if (
                        ["expense", "discount", "payment", "due"].includes(
                            type
                        ) &&
                        transactionType === "in"
                    ) {
                        type = "due_bill";
                    }
                    return {
                        type,
                        transaction_type: transactionType,
                        description: a.description,
                        amount: a.amount,
                    };
                }),
                debit: totalDebits,
                credit: totalCredits,
                notes: notes || null,
            };

            await axios.post("/sales", requestData);
            toast.success("Sales record created successfully!");
            router.push("/sales");
        } catch (err: any) {
            console.error("Failed to save:", err);
            toast.error(
                err.response?.data?.message || "Failed to create record"
            );
        } finally {
            setSaving(false);
        }
    };

    // Type options for adjustments
    const creditTypes = [
        { value: "due_bill", label: "Due Bill Collection" },
        { value: "other", label: "Other (In)" },
    ];
    const debitTypes = [
        { value: "expense", label: "Expense" },
        { value: "discount", label: "Discount" },
        { value: "payment", label: "Payment" },
        { value: "due", label: "Due" },
        { value: "other", label: "Other (Out)" },
    ];

    if (loading) {
        return (
            <LayoutWrapper>
                <div className="flex items-center justify-center min-h-[400px]">
                    <Loader2 className="h-8 w-8 animate-spin text-red-500" />
                </div>
            </LayoutWrapper>
        );
    }

    const formattedDate = dateParam
        ? new Date(dateParam).toLocaleDateString("en-IN", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
          })
        : "";

    return (
        <LayoutWrapper>
            <Toaster position="top-right" />
            <div className="space-y-6 max-w-5xl mx-auto">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => router.push("/sales")}
                            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                        >
                            <ArrowLeft className="h-5 w-5 text-slate-600" />
                        </button>
                        <div>
                            <h1 className="text-2xl font-bold text-slate-800">
                                Add Sales Record
                            </h1>
                            <div className="flex items-center gap-2 text-slate-500 text-sm mt-1">
                                <Calendar className="h-4 w-4" />
                                {formattedDate}
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl font-medium hover:from-red-600 hover:to-red-700 disabled:opacity-50 transition-all shadow-sm"
                    >
                        {saving ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <Save className="h-4 w-4" />
                        )}
                        Save Record
                    </button>
                </div>

                {/* Opening Cash */}
                <div className="bg-white rounded-xl border border-slate-200 p-6">
                    <h3 className="text-lg font-semibold text-slate-900 mb-4">
                        Opening Cash
                    </h3>
                    <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-600">
                            Cash balance at start of day
                        </span>
                        <input
                            type="number"
                            value={openingCash}
                            onChange={(e) =>
                                setOpeningCash(Number(e.target.value))
                            }
                            className="w-48 rounded-lg border border-slate-300 px-3 py-2 text-right text-lg font-bold text-amber-600 focus:ring-2 focus:ring-red-500 focus:border-red-500"
                        />
                    </div>
                </div>

                {/* Sales Items */}
                <div className="bg-white rounded-xl border border-slate-200 p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-slate-900">
                            Sales Items
                        </h3>
                        <div className="flex items-center gap-4">
                            <div className="text-lg font-bold text-emerald-600">
                                Total: ৳{totalSales.toLocaleString()}
                            </div>
                            <button
                                onClick={handleAddSalesItem}
                                className="inline-flex items-center gap-2 px-3 py-2 bg-emerald-600 text-white rounded-lg text-sm hover:bg-emerald-700"
                            >
                                <Plus className="h-4 w-4" />
                                Add Item
                            </button>
                        </div>
                    </div>

                    {salesItems.length === 0 ? (
                        <div className="text-center py-8 text-slate-500">
                            No sales items. Click "Add Item" to add products
                            sold.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-slate-50 border-b border-slate-200">
                                    <tr>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-slate-700 uppercase">
                                            Product
                                        </th>
                                        <th className="px-4 py-3 text-center text-xs font-medium text-slate-700 uppercase">
                                            Qty Sold
                                        </th>
                                        <th className="px-4 py-3 text-center text-xs font-medium text-slate-700 uppercase">
                                            Price/Unit
                                        </th>
                                        <th className="px-4 py-3 text-right text-xs font-medium text-slate-700 uppercase">
                                            Revenue
                                        </th>
                                        <th className="px-4 py-3 text-center text-xs font-medium text-slate-700 uppercase">
                                            Action
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200">
                                    {salesItems.map((item, index) => (
                                        <tr
                                            key={index}
                                            className="hover:bg-slate-50"
                                        >
                                            <td className="px-4 py-3">
                                                <select
                                                    value={item.product_id}
                                                    onChange={(e) =>
                                                        handleUpdateSalesItem(
                                                            index,
                                                            "product_id",
                                                            Number(
                                                                e.target.value
                                                            )
                                                        )
                                                    }
                                                    className="w-full rounded border border-slate-300 px-2 py-1 text-sm"
                                                >
                                                    {inventoryItems.map((p) => (
                                                        <option
                                                            key={p.id}
                                                            value={Number(p.id)}
                                                        >
                                                            {p.name}
                                                        </option>
                                                    ))}
                                                </select>
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <input
                                                    type="number"
                                                    value={item.quantity_sold}
                                                    onChange={(e) =>
                                                        handleUpdateSalesItem(
                                                            index,
                                                            "quantity_sold",
                                                            Number(
                                                                e.target.value
                                                            )
                                                        )
                                                    }
                                                    className="w-20 rounded border border-slate-300 px-2 py-1 text-center text-sm"
                                                    min="0"
                                                />
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <input
                                                    type="number"
                                                    value={item.price_per_unit}
                                                    onChange={(e) =>
                                                        handleUpdateSalesItem(
                                                            index,
                                                            "price_per_unit",
                                                            Number(
                                                                e.target.value
                                                            )
                                                        )
                                                    }
                                                    className="w-24 rounded border border-slate-300 px-2 py-1 text-center text-sm"
                                                    min="0"
                                                />
                                            </td>
                                            <td className="px-4 py-3 text-right font-bold text-emerald-600">
                                                ৳{item.revenue.toLocaleString()}
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <button
                                                    onClick={() =>
                                                        handleRemoveSalesItem(
                                                            index
                                                        )
                                                    }
                                                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                                                >
                                                    <X className="h-4 w-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {/* Adjustments */}
                <div className="bg-white rounded-xl border border-slate-200 p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-slate-900">
                            Adjustments & Expenses
                        </h3>
                        <button
                            onClick={handleAddAdjustment}
                            className="inline-flex items-center gap-2 px-3 py-2 bg-purple-600 text-white rounded-lg text-sm hover:bg-purple-700"
                        >
                            <Plus className="h-4 w-4" />
                            Add Entry
                        </button>
                    </div>

                    {adjustments.length === 0 ? (
                        <div className="text-center py-6 text-slate-500 bg-slate-50 rounded-lg">
                            No adjustments. Click "Add Entry" to add expenses or
                            credits.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {adjustments.map((adj, index) => {
                                const typeOptions =
                                    adj.transactionType === "credit"
                                        ? creditTypes
                                        : debitTypes;

                                return (
                                    <div
                                        key={adj.id}
                                        className={`grid grid-cols-1 md:grid-cols-5 gap-3 p-3 border rounded-xl ${
                                            adj.transactionType === "credit"
                                                ? "border-emerald-200 bg-emerald-50/50"
                                                : "border-red-200 bg-red-50/50"
                                        }`}
                                    >
                                        <div>
                                            <label className="block text-xs font-medium text-slate-700 mb-1">
                                                Credit/Debit
                                            </label>
                                            <select
                                                value={adj.transactionType}
                                                onChange={(e) => {
                                                    const newType = e.target
                                                        .value as
                                                        | "credit"
                                                        | "debit";
                                                    const defaultType =
                                                        newType === "credit"
                                                            ? "due_bill"
                                                            : "expense";
                                                    handleUpdateAdjustment(
                                                        index,
                                                        "transactionType",
                                                        newType,
                                                        { type: defaultType }
                                                    );
                                                }}
                                                className={`w-full rounded-lg border px-2 py-1.5 text-sm font-medium ${
                                                    adj.transactionType ===
                                                    "credit"
                                                        ? "border-emerald-400 bg-emerald-100 text-emerald-700"
                                                        : "border-red-400 bg-red-100 text-red-700"
                                                }`}
                                            >
                                                <option value="credit">
                                                    Credit (+)
                                                </option>
                                                <option value="debit">
                                                    Debit (-)
                                                </option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-slate-700 mb-1">
                                                Type
                                            </label>
                                            <select
                                                value={adj.type}
                                                onChange={(e) =>
                                                    handleUpdateAdjustment(
                                                        index,
                                                        "type",
                                                        e.target.value
                                                    )
                                                }
                                                className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                                            >
                                                {typeOptions.map((opt) => (
                                                    <option
                                                        key={opt.value}
                                                        value={opt.value}
                                                    >
                                                        {opt.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="md:col-span-2">
                                            <label className="block text-xs font-medium text-slate-700 mb-1">
                                                Description
                                            </label>
                                            <input
                                                type="text"
                                                value={adj.description}
                                                onChange={(e) =>
                                                    handleUpdateAdjustment(
                                                        index,
                                                        "description",
                                                        e.target.value
                                                    )
                                                }
                                                className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                                                placeholder="Description"
                                            />
                                        </div>
                                        <div className="flex items-end gap-2">
                                            <div className="flex-1">
                                                <label className="block text-xs font-medium text-slate-700 mb-1">
                                                    Amount
                                                </label>
                                                <input
                                                    type="number"
                                                    value={adj.amount}
                                                    onChange={(e) =>
                                                        handleUpdateAdjustment(
                                                            index,
                                                            "amount",
                                                            Number(
                                                                e.target.value
                                                            )
                                                        )
                                                    }
                                                    className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                                                    min="0"
                                                />
                                            </div>
                                            <button
                                                onClick={() =>
                                                    handleRemoveAdjustment(
                                                        index
                                                    )
                                                }
                                                className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                                            >
                                                <X className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* Adjustment Totals */}
                    <div className="mt-4 grid grid-cols-3 gap-4">
                        <div className="p-3 bg-emerald-50 rounded-xl">
                            <div className="text-xs text-slate-600 mb-1">
                                Total Credits
                            </div>
                            <div className="text-lg font-bold text-emerald-600">
                                ৳{totalCredits.toLocaleString()}
                            </div>
                        </div>
                        <div className="p-3 bg-red-50 rounded-xl">
                            <div className="text-xs text-slate-600 mb-1">
                                Total Debits
                            </div>
                            <div className="text-lg font-bold text-red-600">
                                ৳{totalDebits.toLocaleString()}
                            </div>
                        </div>
                        <div className="p-3 bg-purple-50 rounded-xl">
                            <div className="text-xs text-slate-600 mb-1">
                                Net Adjustment
                            </div>
                            <div
                                className={`text-lg font-bold ${
                                    totalCredits - totalDebits >= 0
                                        ? "text-purple-600"
                                        : "text-red-600"
                                }`}
                            >
                                ৳{(totalCredits - totalDebits).toLocaleString()}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Closing Cash */}
                <div className="bg-white rounded-xl border border-slate-200 p-6">
                    <h3 className="text-lg font-semibold text-slate-900 mb-4">
                        Closing Cash
                    </h3>
                    <div className="space-y-4">
                        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                            <span className="text-sm text-slate-600">
                                Calculated Closing Cash
                            </span>
                            <span className="text-lg font-bold text-slate-700">
                                ৳{calculatedClosingCash.toLocaleString()}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-600">
                                Actual Closing Cash (editable)
                            </span>
                            <input
                                type="number"
                                value={closingCash}
                                onChange={(e) =>
                                    setClosingCash(Number(e.target.value))
                                }
                                className="w-48 rounded-lg border border-slate-300 px-3 py-2 text-right text-lg font-bold text-amber-600 focus:ring-2 focus:ring-red-500 focus:border-red-500"
                            />
                        </div>
                        {closingCash !== calculatedClosingCash &&
                            closingCash > 0 && (
                                <div className="text-sm text-amber-600">
                                    ⚠️ Actual closing cash differs from
                                    calculated by ৳
                                    {Math.abs(
                                        closingCash - calculatedClosingCash
                                    ).toLocaleString()}
                                </div>
                            )}
                    </div>
                </div>

                {/* Notes */}
                <div className="bg-white rounded-xl border border-slate-200 p-6">
                    <h3 className="text-lg font-semibold text-slate-900 mb-4">
                        Notes
                    </h3>
                    <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500"
                        rows={3}
                        placeholder="Add notes..."
                    />
                </div>

                {/* Summary */}
                <div className="bg-gradient-to-r from-slate-800 to-slate-900 rounded-xl p-6 text-white">
                    <h3 className="text-lg font-semibold mb-4">
                        Daily Summary
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div>
                            <div className="text-xs text-slate-400 mb-1">
                                Opening Cash
                            </div>
                            <div className="text-xl font-bold text-amber-400">
                                ৳{openingCash.toLocaleString()}
                            </div>
                        </div>
                        <div>
                            <div className="text-xs text-slate-400 mb-1">
                                Total Sales
                            </div>
                            <div className="text-xl font-bold text-emerald-400">
                                ৳{totalSales.toLocaleString()}
                            </div>
                        </div>
                        <div>
                            <div className="text-xs text-slate-400 mb-1">
                                Net Adjustments
                            </div>
                            <div
                                className={`text-xl font-bold ${
                                    totalCredits - totalDebits >= 0
                                        ? "text-purple-400"
                                        : "text-red-400"
                                }`}
                            >
                                ৳{(totalCredits - totalDebits).toLocaleString()}
                            </div>
                        </div>
                        <div>
                            <div className="text-xs text-slate-400 mb-1">
                                Closing Cash
                            </div>
                            <div className="text-xl font-bold text-amber-400">
                                ৳
                                {(
                                    closingCash || calculatedClosingCash
                                ).toLocaleString()}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </LayoutWrapper>
    );
}

export default function AddSalesRecordPage() {
    return (
        <Suspense
            fallback={
                <LayoutWrapper>
                    <div className="flex items-center justify-center min-h-[400px]">
                        <Loader2 className="h-8 w-8 animate-spin text-red-500" />
                    </div>
                </LayoutWrapper>
            }
        >
            <AddSalesRecordContent />
        </Suspense>
    );
}
