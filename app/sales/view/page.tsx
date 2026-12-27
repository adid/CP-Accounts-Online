"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import LayoutWrapper from "@/components/LayoutWrapper";
import axios from "@/lib/axios";
import {
    ArrowLeft,
    Save,
    Loader2,
    Edit2,
    Calendar,
    X,
    Plus,
    Package,
} from "lucide-react";
import { Toaster, toast } from "react-hot-toast";
import { SalesAdjustment, InventoryItem } from "@/types/sales";

interface SalesItem {
    id: number;
    product_id: number;
    product: {
        id: number;
        name: string;
        category: string;
    };
    quantity_sold: number;
    price_per_unit: string;
    revenue: string;
}

interface Adjustment {
    id: number;
    type: string;
    transaction_type: string;
    description: string;
    amount: string;
}

interface DailySaleRecord {
    id: number;
    date: string;
    user_id: number;
    total_sales: string;
    opening_cash: string;
    debit: string;
    credit: string;
    closing_cash: string;
    notes: string | null;
    sales_items: SalesItem[];
    adjustments: Adjustment[];
    user?: {
        name: string;
    };
}

function DailySalesDetailContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const id = (searchParams.get("id") ?? "") as string;

    const [record, setRecord] = useState<DailySaleRecord | null>(null);
    const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);

    // Editable state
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

    // Get user role
    const userRole =
        typeof window !== "undefined"
            ? JSON.parse(localStorage.getItem("authUser") || "{}")?.role || null
            : null;

    useEffect(() => {
        fetchRecord();
        fetchInventory();
    }, [id]);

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
        }
    };

    const fetchRecord = async () => {
        try {
            setLoading(true);
            const response = await axios.get(`/sales/${id}`);
            const data = response.data;
            setRecord(data);

            // Initialize editable state
            setOpeningCash(parseFloat(data.opening_cash) || 0);
            setClosingCash(parseFloat(data.closing_cash) || 0);
            setSalesItems(
                data.sales_items?.map((item: SalesItem) => ({
                    product_id: item.product_id,
                    product_name: item.product?.name || "Unknown",
                    quantity_sold: item.quantity_sold,
                    price_per_unit: parseFloat(item.price_per_unit),
                    revenue: parseFloat(item.revenue),
                })) || []
            );
            setAdjustments(
                data.adjustments?.map((adj: Adjustment) => ({
                    id: adj.id.toString(),
                    type: adj.type as SalesAdjustment["type"],
                    transactionType:
                        adj.transaction_type === "in" ? "credit" : "debit",
                    description: adj.description,
                    amount: parseFloat(adj.amount),
                })) || []
            );
            setNotes(data.notes || "");
        } catch (err: any) {
            console.error("Failed to fetch record:", err);
            toast.error("Failed to load sales record");
        } finally {
            setLoading(false);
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

    const handleUpdateSalesItem = (
        index: number,
        field: string,
        value: number
    ) => {
        setSalesItems((prev) => {
            const updated = [...prev];
            updated[index] = { ...updated[index], [field]: value };
            if (field === "quantity_sold" || field === "price_per_unit") {
                updated[index].revenue =
                    updated[index].quantity_sold *
                    updated[index].price_per_unit;
            }
            return updated;
        });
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
                date: record?.date,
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
                    // Auto-correct invalid combinations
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

            await axios.put(`/sales/${id}`, requestData);
            toast.success("Sales record updated successfully!");
            setIsEditMode(false);
            fetchRecord();
        } catch (err: any) {
            console.error("Failed to save:", err);
            toast.error(
                err.response?.data?.message || "Failed to update record"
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

    if (!record) {
        return (
            <LayoutWrapper>
                <div className="text-center py-12">
                    <p className="text-slate-600">Sales record not found.</p>
                    <button
                        onClick={() => router.push("/sales")}
                        className="mt-4 text-red-600 hover:text-red-700 font-medium"
                    >
                        ← Back to Sales
                    </button>
                </div>
            </LayoutWrapper>
        );
    }

    const formattedDate = new Date(record.date).toLocaleDateString("en-IN", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
    });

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
                                Daily Sales Record
                            </h1>
                            <div className="flex items-center gap-2 text-slate-500 text-sm mt-1">
                                <Calendar className="h-4 w-4" />
                                {formattedDate}
                            </div>
                        </div>
                    </div>
                    {userRole === "Owner" && !isEditMode && (
                        <button
                            onClick={() => setIsEditMode(true)}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 text-white rounded-xl font-medium hover:from-amber-600 hover:to-amber-700 transition-all shadow-sm"
                        >
                            <Edit2 className="h-4 w-4" />
                            Edit Record
                        </button>
                    )}
                    {isEditMode && (
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => {
                                    setIsEditMode(false);
                                    fetchRecord();
                                }}
                                className="px-4 py-2 text-slate-600 hover:text-slate-800 font-medium"
                            >
                                Cancel
                            </button>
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
                                Save Changes
                            </button>
                        </div>
                    )}
                </div>

                {/* Status Banner */}
                {isEditMode && (
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800">
                        <strong>✏️ Edit Mode:</strong> You are editing this
                        sales record. Changes will be saved when you click Save.
                    </div>
                )}

                {/* Opening Cash */}
                <div className="bg-white rounded-xl border border-slate-200 p-6">
                    <h3 className="text-lg font-semibold text-slate-900 mb-4">
                        Opening Cash
                    </h3>
                    <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-600">
                            Cash balance at start of day
                        </span>
                        {isEditMode ? (
                            <input
                                type="number"
                                value={openingCash}
                                onChange={(e) =>
                                    setOpeningCash(Number(e.target.value))
                                }
                                className="w-48 rounded-lg border border-slate-300 px-3 py-2 text-right text-lg font-bold text-amber-600 focus:ring-2 focus:ring-red-500 focus:border-red-500"
                            />
                        ) : (
                            <span className="text-xl font-bold text-amber-600">
                                ৳{openingCash.toLocaleString()}
                            </span>
                        )}
                    </div>
                </div>

                {/* Sales Items */}
                <div className="bg-white rounded-xl border border-slate-200 p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-slate-900">
                            Sales Items
                        </h3>
                        <div className="text-lg font-bold text-emerald-600">
                            Total: ৳{totalSales.toLocaleString()}
                        </div>
                    </div>

                    {salesItems.length === 0 ? (
                        <div className="text-center py-8 text-slate-500">
                            No sales items recorded for this day.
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
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200">
                                    {salesItems.map((item, index) => (
                                        <tr
                                            key={item.product_id}
                                            className="hover:bg-slate-50"
                                        >
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-2">
                                                    <Package className="h-4 w-4 text-slate-400" />
                                                    <span className="font-medium text-slate-900">
                                                        {item.product_name}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                {isEditMode ? (
                                                    <input
                                                        type="number"
                                                        value={
                                                            item.quantity_sold
                                                        }
                                                        onChange={(e) =>
                                                            handleUpdateSalesItem(
                                                                index,
                                                                "quantity_sold",
                                                                Number(
                                                                    e.target
                                                                        .value
                                                                )
                                                            )
                                                        }
                                                        className="w-20 rounded border border-slate-300 px-2 py-1 text-center text-sm"
                                                        min="0"
                                                    />
                                                ) : (
                                                    <span className="text-slate-700">
                                                        {item.quantity_sold}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                {isEditMode ? (
                                                    <input
                                                        type="number"
                                                        value={
                                                            item.price_per_unit
                                                        }
                                                        onChange={(e) =>
                                                            handleUpdateSalesItem(
                                                                index,
                                                                "price_per_unit",
                                                                Number(
                                                                    e.target
                                                                        .value
                                                                )
                                                            )
                                                        }
                                                        className="w-24 rounded border border-slate-300 px-2 py-1 text-center text-sm"
                                                        min="0"
                                                    />
                                                ) : (
                                                    <span className="text-slate-700">
                                                        ৳{item.price_per_unit}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-right font-bold text-emerald-600">
                                                ৳{item.revenue.toLocaleString()}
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
                        {isEditMode && (
                            <button
                                onClick={handleAddAdjustment}
                                className="inline-flex items-center gap-2 px-3 py-2 bg-purple-600 text-white rounded-lg text-sm hover:bg-purple-700"
                            >
                                <Plus className="h-4 w-4" />
                                Add Entry
                            </button>
                        )}
                    </div>

                    {adjustments.length === 0 ? (
                        <div className="text-center py-6 text-slate-500 bg-slate-50 rounded-lg">
                            No adjustments recorded for this day.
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
                                            {isEditMode ? (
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
                                                            {
                                                                type: defaultType,
                                                            }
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
                                            ) : (
                                                <span
                                                    className={`inline-block px-2 py-1 rounded text-sm font-medium ${
                                                        adj.transactionType ===
                                                        "credit"
                                                            ? "bg-emerald-100 text-emerald-700"
                                                            : "bg-red-100 text-red-700"
                                                    }`}
                                                >
                                                    {adj.transactionType ===
                                                    "credit"
                                                        ? "Credit (+)"
                                                        : "Debit (-)"}
                                                </span>
                                            )}
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-slate-700 mb-1">
                                                Type
                                            </label>
                                            {isEditMode ? (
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
                                            ) : (
                                                <span className="text-sm text-slate-700 capitalize">
                                                    {adj.type.replace("_", " ")}
                                                </span>
                                            )}
                                        </div>
                                        <div className="md:col-span-2">
                                            <label className="block text-xs font-medium text-slate-700 mb-1">
                                                Description
                                            </label>
                                            {isEditMode ? (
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
                                            ) : (
                                                <span className="text-sm text-slate-700">
                                                    {adj.description}
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-end gap-2">
                                            <div className="flex-1">
                                                <label className="block text-xs font-medium text-slate-700 mb-1">
                                                    Amount
                                                </label>
                                                {isEditMode ? (
                                                    <input
                                                        type="number"
                                                        value={adj.amount}
                                                        onChange={(e) =>
                                                            handleUpdateAdjustment(
                                                                index,
                                                                "amount",
                                                                Number(
                                                                    e.target
                                                                        .value
                                                                )
                                                            )
                                                        }
                                                        className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                                                        min="0"
                                                    />
                                                ) : (
                                                    <span
                                                        className={`text-sm font-bold ${
                                                            adj.transactionType ===
                                                            "credit"
                                                                ? "text-emerald-600"
                                                                : "text-red-600"
                                                        }`}
                                                    >
                                                        ৳
                                                        {adj.amount.toLocaleString()}
                                                    </span>
                                                )}
                                            </div>
                                            {isEditMode && (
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
                                            )}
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

                {/* Notes */}
                <div className="bg-white rounded-xl border border-slate-200 p-6">
                    <h3 className="text-lg font-semibold text-slate-900 mb-4">
                        Notes
                    </h3>
                    {isEditMode ? (
                        <textarea
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500"
                            rows={3}
                            placeholder="Add notes..."
                        />
                    ) : notes ? (
                        <p className="text-slate-700">{notes}</p>
                    ) : (
                        <p className="text-slate-500 italic">
                            No notes recorded.
                        </p>
                    )}
                </div>

                {/* Closing Cash - Editable Section */}
                {isEditMode && (
                    <div className="bg-white rounded-xl border border-slate-200 p-6">
                        <h3 className="text-lg font-semibold text-slate-900 mb-4">
                            Closing Cash
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="p-4 bg-slate-50 rounded-xl">
                                <div className="text-sm text-slate-600 mb-2">
                                    Calculated Closing Cash
                                </div>
                                <div className="text-2xl font-bold text-slate-700">
                                    ৳{calculatedClosingCash.toLocaleString()}
                                </div>
                                <p className="text-xs text-slate-500 mt-2">
                                    Opening + Sales + Credits - Debits
                                </p>
                            </div>
                            <div className="p-4 bg-amber-50 border-2 border-amber-200 rounded-xl">
                                <label className="text-sm text-slate-700 font-medium mb-2 block">
                                    Actual Closing Cash
                                </label>
                                <input
                                    type="number"
                                    value={closingCash}
                                    onChange={(e) =>
                                        setClosingCash(Number(e.target.value))
                                    }
                                    className="w-full rounded-lg border border-amber-300 px-4 py-3 text-xl font-bold text-amber-600 focus:ring-2 focus:ring-red-500 focus:border-red-500"
                                />
                                {closingCash !== calculatedClosingCash && (
                                    <p className="text-xs text-amber-700 mt-2">
                                        Difference: ৳
                                        {Math.abs(
                                            closingCash - calculatedClosingCash
                                        ).toLocaleString()}{" "}
                                        {closingCash > calculatedClosingCash
                                            ? "(excess)"
                                            : "(shortage)"}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                )}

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
                                ৳{closingCash.toLocaleString()}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </LayoutWrapper>
    );
}

export default function DailySalesDetailPage() {
    return (
        <Suspense fallback={null}>
            <DailySalesDetailContent />
        </Suspense>
    );
}
