"use client";

import React, { memo, useMemo } from "react";
import { Calendar, Hash, User, Building2, Phone, MapPin } from "lucide-react";
import { LineItem } from "./types";

interface PurchaseDetailsProps {
    date: string;
    purchaseId: string;
    supplier: string;
    supplierPhone?: string;
    supplierAddress?: string;
    username?: string;
    items: LineItem[];
    productCost?: number;
    extras?: number;
    subtotal: number;
    overallDiscount: number;
    totalPayable: number;
    paidAmount?: number;
    paymentStatus?: "paid" | "due";
    dueAmount?: number;
}

const clamp = (n: number, min = 0, max = Number.MAX_SAFE_INTEGER) =>
    Math.min(Math.max(n, min), max);
const lineTotal = (it: LineItem) => clamp(it.qty, 0) * clamp(it.unitCost, 0);

// Format time in 12-hour format (e.g., 3:45 pm)
const formatTime12h = (date: Date): string => {
    let hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? "pm" : "am";
    hours = hours % 12;
    hours = hours ? hours : 12;
    const minutesStr = minutes < 10 ? `0${minutes}` : minutes;
    return `${hours}:${minutesStr} ${ampm}`;
};

const PurchaseDetailsView = memo(function PurchaseDetailsView({
    date,
    purchaseId,
    supplier,
    supplierPhone,
    supplierAddress,
    username,
    items,
    productCost,
    extras,
    subtotal,
    overallDiscount,
    totalPayable,
    paidAmount,
    paymentStatus,
    dueAmount,
}: PurchaseDetailsProps) {
    const formattedDateTime = useMemo(() => {
        const dateObj = new Date(date);
        const day = dateObj.getDate();
        const month = dateObj.toLocaleString("en-US", { month: "long" });
        const year = dateObj.getFullYear();
        const time = formatTime12h(dateObj);
        return `${day} ${month} ${year} ${time}`;
    }, [date]);

    return (
        <div className="space-y-4">
            {/* Order Header Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Order Details Box */}
                <div className="bg-red-50 rounded-xl border border-red-200 p-4">
                    <h3 className="text-xs font-semibold text-red-600 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <Hash className="h-3.5 w-3.5" />
                        Order Details
                    </h3>
                    <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-600 flex items-center gap-2">
                                <Hash className="h-3.5 w-3.5 text-slate-400" />
                                Order Number:
                            </span>
                            <span className="text-sm font-semibold text-slate-800">
                                {purchaseId}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-600 flex items-center gap-2">
                                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                                Date:
                            </span>
                            <span className="text-sm font-semibold text-slate-800">
                                {formattedDateTime}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-600 flex items-center gap-2">
                                <User className="h-3.5 w-3.5 text-slate-400" />
                                Created By:
                            </span>
                            <span className="text-sm font-semibold text-slate-800">
                                {username || "N/A"}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Supplier Info Box */}
                <div className="bg-amber-50 rounded-xl border border-amber-200 p-4">
                    <h3 className="text-xs font-semibold text-amber-600 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <Building2 className="h-3.5 w-3.5" />
                        Supplier Information
                    </h3>
                    <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-600 flex items-center gap-2">
                                <Building2 className="h-3.5 w-3.5 text-slate-400" />
                                Supplier:
                            </span>
                            <span className="text-sm font-semibold text-slate-800">
                                {supplier || "N/A"}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-600 flex items-center gap-2">
                                <Phone className="h-3.5 w-3.5 text-slate-400" />
                                Contact:
                            </span>
                            <span className="text-sm font-semibold text-slate-800">
                                {supplierPhone || "N/A"}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-600 flex items-center gap-2">
                                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                                Address:
                            </span>
                            <span className="text-sm font-semibold text-slate-800 text-right max-w-[60%] truncate">
                                {supplierAddress || "N/A"}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Products Table */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gradient-to-r from-red-500 to-red-600 text-white">
                            <tr>
                                <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wider">
                                    #
                                </th>
                                <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wider">
                                    Product
                                </th>
                                <th className="px-4 py-2.5 text-center text-xs font-medium uppercase tracking-wider">
                                    Unit
                                </th>
                                <th className="px-4 py-2.5 text-center text-xs font-medium uppercase tracking-wider">
                                    Qty
                                </th>
                                <th className="px-4 py-2.5 text-right text-xs font-medium uppercase tracking-wider">
                                    Unit Cost
                                </th>
                                <th className="px-4 py-2.5 text-right text-xs font-medium uppercase tracking-wider">
                                    Total
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {items.map((it, idx) => (
                                <tr
                                    key={idx}
                                    className="hover:bg-slate-50 transition-colors"
                                >
                                    <td className="px-4 py-2.5 text-sm text-slate-500">
                                        {idx + 1}
                                    </td>
                                    <td className="px-4 py-2.5 text-sm font-medium text-slate-800">
                                        {it.product}
                                    </td>
                                    <td className="px-4 py-2.5 text-center text-sm text-slate-600">
                                        {it.uom}
                                    </td>
                                    <td className="px-4 py-2.5 text-center text-sm text-slate-700">
                                        {it.qty}
                                    </td>
                                    <td className="px-4 py-2.5 text-right text-sm text-slate-700">
                                        {it.unitCost.toFixed(2)}
                                    </td>
                                    <td className="px-4 py-2.5 text-right text-sm font-medium text-slate-800">
                                        {lineTotal(it).toFixed(2)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Summary Section */}
            <div className="bg-slate-50 rounded-xl border border-slate-200 p-4">
                <div className="max-w-sm ml-auto space-y-2">
                    {/* Subtotal */}
                    <div className="flex justify-between text-sm">
                        <span className="text-slate-600">Subtotal:</span>
                        <span className="font-medium text-slate-800">
                            {subtotal.toFixed(2)}
                        </span>
                    </div>

                    {/* Extras - Always show */}
                    <div className="flex justify-between text-sm">
                        <span className="text-slate-600">Extras (+):</span>
                        <span className="font-medium text-amber-600">
                            +{(extras || 0).toFixed(2)}
                        </span>
                    </div>

                    {/* Discount */}
                    <div className="flex justify-between text-sm">
                        <span className="text-slate-600">Discount (-):</span>
                        <span className="font-medium text-emerald-600">
                            -{overallDiscount.toFixed(2)}
                        </span>
                    </div>

                    {/* Total Payable */}
                    <div className="border-t border-slate-200 pt-2 mt-2 flex justify-between items-center">
                        <span className="font-semibold text-slate-800">
                            Total Payable:
                        </span>
                        <span className="text-lg font-bold text-red-600">
                            Tk {totalPayable.toFixed(2)}
                        </span>
                    </div>

                    {/* Paid */}
                    {paidAmount !== undefined && (
                        <div className="flex justify-between text-sm">
                            <span className="text-slate-600">Paid:</span>
                            <span className="font-semibold text-emerald-600">
                                {paidAmount.toFixed(2)}
                            </span>
                        </div>
                    )}

                    {/* Payment Status */}
                    {paymentStatus && (
                        <div className="flex justify-between items-center text-sm">
                            <span className="text-slate-600">
                                Payment Status:
                            </span>
                            {paymentStatus === "paid" ? (
                                <span className="px-2.5 py-0.5 text-xs font-semibold bg-emerald-100 text-emerald-700 rounded-full">
                                    Paid
                                </span>
                            ) : (
                                <span className="px-2.5 py-0.5 text-xs font-semibold bg-amber-100 text-amber-700 rounded-full">
                                    Due
                                </span>
                            )}
                        </div>
                    )}

                    {/* Due Amount */}
                    {dueAmount !== undefined && (
                        <div className="border-t border-slate-200 pt-2 mt-2 flex justify-between items-center">
                            <span className="font-semibold text-slate-800">
                                Due Amount:
                            </span>
                            <span
                                className={`text-lg font-bold ${
                                    dueAmount > 0
                                        ? "text-red-600"
                                        : "text-slate-400"
                                }`}
                            >
                                Tk {dueAmount.toFixed(2)}
                            </span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
});

export default PurchaseDetailsView;
