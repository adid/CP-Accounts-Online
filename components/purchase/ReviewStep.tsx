"use client";

import React, { useMemo, useState, useEffect } from "react";
import { Calendar } from "lucide-react";
import { DiscountType, LineItem } from "./types";

type Props = {
    supplier: string;
    items: LineItem[];
    updateItem: (
        idx: number,
        key: keyof LineItem,
        value: LineItem[keyof LineItem]
    ) => void;
    adjustQty: (idx: number, delta: number) => void;
    removeItem: (idx: number) => void;
    overallType: DiscountType;
    setOverallType: (t: DiscountType) => void;
    overallValue: number;
    setOverallValue: (n: number) => void;
    extras: number;
    setExtras: (n: number) => void;
    date?: string;
    setDate?: (d: string) => void;
    onSave: () => void;
    submitting?: boolean;
};

const clamp = (n: number, min = 0, max = Number.MAX_SAFE_INTEGER) =>
    Math.min(Math.max(n, min), max);

const lineTotal = (it: LineItem) => clamp(it.qty, 0) * clamp(it.unitCost, 0);

export default function ReviewStep({
    supplier,
    items,
    updateItem,
    adjustQty,
    removeItem,
    overallType,
    setOverallType,
    overallValue,
    setOverallValue,
    extras,
    setExtras,
    date,
    setDate,
    onSave,
    submitting = false,
}: Props) {
    // Product cost is the sum of all line totals
    const productCost = useMemo(
        () => items.reduce((s, it) => s + lineTotal(it), 0),
        [items]
    );

    // Subtotal = Product cost + Extras
    const subtotal = useMemo(
        () => productCost + (extras ?? 0),
        [productCost, extras]
    );

    const overallDiscount = useMemo(() => {
        if (overallType === "percent")
            return (subtotal * clamp(overallValue, 0, 100)) / 100;
        if (overallType === "amount")
            return Math.min(clamp(overallValue), subtotal);
        return 0;
    }, [overallType, overallValue, subtotal]);

    // Total = Subtotal - Discount
    const grandTotal = useMemo(
        () => Math.max(subtotal - overallDiscount, 0),
        [subtotal, overallDiscount]
    );

    // Local state for input fields to allow proper editing
    const [extrasInput, setExtrasInput] = useState<string>(String(extras ?? 0));
    const [totalInput, setTotalInput] = useState<string>(String(subtotal));

    // Sync local state when extras prop changes (from parent)
    useEffect(() => {
        setExtrasInput(String(extras ?? 0));
    }, [extras]);

    // Sync total input when subtotal changes
    useEffect(() => {
        setTotalInput(String(subtotal));
    }, [subtotal]);

    // Handle extras input change
    const handleExtrasInputChange = (value: string) => {
        setExtrasInput(value);
        const numValue = parseFloat(value) || 0;
        setExtras(Math.max(numValue, 0));
    };

    // Handle total input change - calculate extras from total
    const handleTotalInputChange = (value: string) => {
        setTotalInput(value);
        const newTotal = parseFloat(value) || 0;
        // subtotal = productCost + extras, so extras = subtotal - productCost
        const newExtras = Math.max(newTotal - productCost, 0);
        setExtras(newExtras);
    };

    // PDF download removed on ReviewStep; available on the confirmation page only

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-white/80 backdrop-blur shadow p-4">
                    <div className="flex items-center justify-between mb-2">
                        <div className="text-lg font-semibold text-slate-800">
                            Items Added
                        </div>
                        <div className="text-sm text-slate-700">
                            {items.length} item(s)
                        </div>
                    </div>
                    <div className="space-y-3">
                        {items.length === 0 && (
                            <div className="text-slate-700 text-sm">
                                No items yet. Go back to add products.
                            </div>
                        )}
                        {items.map((it, idx) => (
                            <div
                                key={idx}
                                className="rounded-xl border border-slate-200 bg-white p-3"
                            >
                                <div className="flex items-start justify-between">
                                    <div>
                                        <div className="font-medium text-slate-800">
                                            {it.product}
                                        </div>
                                    </div>
                                    <button
                                        aria-label="Remove"
                                        onClick={() => removeItem(idx)}
                                        className="text-red-600 hover:text-red-700"
                                    >
                                        ✕
                                    </button>
                                </div>

                                <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3">
                                    <div>
                                        <div className="text-xs text-slate-800 mb-1">
                                            Quantity
                                        </div>
                                        <div className="flex items-center gap-2 text-slate-800">
                                            <button
                                                className="h-8 w-8 rounded-lg border border-slate-300"
                                                onClick={() =>
                                                    adjustQty(idx, -1)
                                                }
                                            >
                                                -
                                            </button>
                                            <input
                                                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-center text-slate-900"
                                                type="number"
                                                value={it.qty}
                                                onChange={(e) =>
                                                    updateItem(
                                                        idx,
                                                        "qty",
                                                        clamp(
                                                            Number(
                                                                e.target.value
                                                            ),
                                                            0
                                                        )
                                                    )
                                                }
                                            />
                                            <button
                                                className="h-8 w-8 rounded-lg border border-slate-300"
                                                onClick={() =>
                                                    adjustQty(idx, +1)
                                                }
                                            >
                                                +
                                            </button>
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-xs text-slate-800 mb-1">
                                            Unit
                                        </div>
                                        <div className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 bg-gray-100">
                                            {it.uom}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-xs text-slate-800 mb-1">
                                            Unit Cost (BDT)
                                        </div>
                                        <input
                                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900"
                                            type="number"
                                            value={it.unitCost}
                                            onChange={(e) =>
                                                updateItem(
                                                    idx,
                                                    "unitCost",
                                                    clamp(
                                                        Number(e.target.value),
                                                        0
                                                    )
                                                )
                                            }
                                        />
                                    </div>
                                </div>

                                <div className="mt-3 text-right text-sm text-slate-700">
                                    Line Total:{" "}
                                    <span className="font-semibold">
                                        {lineTotal(it).toFixed(2)} BDT
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white/80 backdrop-blur shadow p-4">
                <div className="text-lg font-semibold text-slate-800 mb-3">
                    Summary
                </div>
                <div className="space-y-2 text-sm mb-2">
                    <div className="flex justify-between">
                        <span className="text-slate-800">Supplier</span>
                        <span className="font-medium text-slate-700">
                            {supplier || "-"}
                        </span>
                    </div>
                </div>

                {/* Optional Date Picker for backdating */}
                {setDate && (
                    <div className="mt-3 space-y-2">
                        <div className="text-sm font-medium text-slate-700 flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            Purchase Date (Optional)
                        </div>
                        <input
                            type="datetime-local"
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900"
                            value={date || ""}
                            onChange={(e) => setDate(e.target.value)}
                        />
                        <p className="text-xs text-slate-500">
                            Leave empty to use current date/time
                        </p>
                    </div>
                )}

                <div className="space-y-2 text-sm mt-3">
                    <div className="flex justify-between">
                        <span className="text-slate-800">Product Cost</span>
                        <span className="font-medium text-slate-700">
                            {productCost.toFixed(2)} BDT
                        </span>
                    </div>
                </div>

                {/* Extras and Total - Bidirectional Fields */}
                <div className="mt-4 space-y-3">
                    <div>
                        <div className="text-sm font-medium text-slate-700 mb-1">
                            Extras (BDT)
                        </div>
                        <input
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900"
                            type="number"
                            value={extrasInput}
                            onChange={(e) =>
                                handleExtrasInputChange(e.target.value)
                            }
                            placeholder="0"
                            min="0"
                        />
                    </div>
                    <div>
                        <div className="text-sm font-medium text-slate-700 mb-1">
                            Total Amount (BDT)
                        </div>
                        <input
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900"
                            type="number"
                            value={totalInput}
                            onChange={(e) =>
                                handleTotalInputChange(e.target.value)
                            }
                            placeholder="0"
                            min="0"
                        />
                        <p className="text-xs text-slate-500 mt-1">
                            Product Cost + Extras = Subtotal
                        </p>
                    </div>
                </div>

                <div className="space-y-2 text-sm mt-3 border-t border-slate-200 pt-3">
                    <div className="flex justify-between">
                        <span className="text-slate-800">Subtotal</span>
                        <span className="font-medium text-slate-700">
                            {subtotal.toFixed(2)} BDT
                        </span>
                    </div>
                </div>

                <div className="mt-4 space-y-2">
                    <div className="text-sm font-medium text-slate-700">
                        Discount
                    </div>
                    <div className="flex items-center gap-2">
                        <select
                            className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm text-slate-900"
                            value={overallType}
                            onChange={(e) =>
                                setOverallType(e.target.value as DiscountType)
                            }
                        >
                            <option value="none">None</option>
                            <option value="percent">Percentage (%)</option>
                            <option value="amount">Amount (BDT)</option>
                        </select>
                        <input
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900"
                            type="number"
                            value={overallValue}
                            onChange={(e) =>
                                setOverallValue(
                                    clamp(Number(e.target.value), 0)
                                )
                            }
                        />
                    </div>
                </div>

                <div className="mt-4 border-t border-slate-200 pt-3 flex justify-between text-sm">
                    <span className="text-slate-800">Discount</span>
                    <span className="font-medium text-slate-700">
                        -{overallDiscount.toFixed(2)} BDT
                    </span>
                </div>
                <div className="mt-2 flex justify-between text-base">
                    <span className="font-semibold text-slate-800">
                        Total Payable
                    </span>
                    <span className="font-bold text-slate-900">
                        {grandTotal.toFixed(2)} BDT
                    </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3">
                    <div className="flex gap-2">
                        <button
                            onClick={onSave}
                            disabled={submitting}
                            className="w-full rounded-lg bg-red-600 text-white px-4 py-2.5 font-semibold shadow hover:bg-red-700 disabled:bg-red-400 disabled:cursor-not-allowed transition-colors"
                        >
                            {submitting ? "Submitting..." : "Confirm Purchase"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
