import React from "react";
import {
    Calendar,
    TrendingUp,
    TrendingDown,
    Wallet,
    DollarSign,
    Printer,
    Trash2,
    Eye,
    Plus,
    Minus,
} from "lucide-react";
import { DailySalesRecord } from "@/types/sales";
import Link from "next/link";

interface MonthlySummaryCardsProps {
    monthTotals: {
        sales: number;
        credits: number;
        debits: number;
        cashInHand: number;
        netProfit: number;
    };
}

export const MonthlySummaryCards: React.FC<MonthlySummaryCardsProps> = ({
    monthTotals,
}) => {
    return (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className="h-5 w-5 text-emerald-600" />
                    <span className="text-sm text-slate-600">Total Sales</span>
                </div>
                <div className="text-2xl font-bold text-emerald-600">
                    ৳{monthTotals.sales.toLocaleString()}
                </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className="h-5 w-5 text-emerald-600" />
                    <span className="text-sm text-slate-600">
                        Total Credits
                    </span>
                </div>
                <div className="text-2xl font-bold text-emerald-600">
                    ৳{monthTotals.credits.toLocaleString()}
                </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="flex items-center gap-2 mb-2">
                    <TrendingDown className="h-5 w-5 text-red-600" />
                    <span className="text-sm text-slate-600">Total Debits</span>
                </div>
                <div className="text-2xl font-bold text-red-600">
                    ৳{monthTotals.debits.toLocaleString()}
                </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="flex items-center gap-2 mb-2">
                    <Wallet className="h-5 w-5 text-amber-600" />
                    <span className="text-sm text-slate-600">Cash in Hand</span>
                </div>
                <div className="text-2xl font-bold text-amber-600">
                    ৳{monthTotals.cashInHand.toLocaleString()}
                </div>
            </div>

            <div
                className={`rounded-xl border p-4 ${
                    monthTotals.netProfit >= 0
                        ? "bg-emerald-50 border-emerald-200"
                        : "bg-red-50 border-red-200"
                }`}
            >
                <div className="flex items-center gap-2 mb-2">
                    <DollarSign
                        className={`h-5 w-5 ${
                            monthTotals.netProfit >= 0
                                ? "text-emerald-600"
                                : "text-red-600"
                        }`}
                    />
                    <span className="text-sm text-slate-600">Net Profit</span>
                </div>
                <div
                    className={`text-2xl font-bold ${
                        monthTotals.netProfit >= 0
                            ? "text-emerald-600"
                            : "text-red-600"
                    }`}
                >
                    ৳{monthTotals.netProfit.toLocaleString()}
                </div>
            </div>
        </div>
    );
};

interface DailySalesTableProps {
    records: DailySalesRecord[];
    filterMonth: string;
    onPrint: (record: DailySalesRecord) => void;
    onDelete: (recordId: string) => void;
}

export const DailySalesTable: React.FC<DailySalesTableProps> = ({
    records,
    filterMonth,
    onPrint,
    onDelete,
}) => {
    // Generate all dates for the selected month
    const getAllDatesInMonth = (monthStr: string) => {
        const [year, month] = monthStr.split("-").map(Number);
        const daysInMonth = new Date(year, month, 0).getDate();
        const today = new Date().toISOString().split("T")[0];
        const dates: {
            date: string;
            isPast: boolean;
            isToday: boolean;
            isFuture: boolean;
        }[] = [];

        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(
                day
            ).padStart(2, "0")}`;
            dates.push({
                date: dateStr,
                isPast: dateStr < today,
                isToday: dateStr === today,
                isFuture: dateStr > today,
            });
        }

        return dates;
    };

    const allDates = getAllDatesInMonth(filterMonth);
    const recordsMap = new Map(records.map((r) => [r.date, r]));

    return (
        <div className="bg-white rounded-xl border border-slate-200">
            <div className="p-6 border-b border-slate-200">
                <h2 className="text-xl font-bold text-slate-900">
                    Daily Sales Records
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                    Complete breakdown of all days in the month
                </p>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full">
                    <thead className="bg-slate-50 border-b border-slate-200">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-700 uppercase">
                                Date
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-700 uppercase">
                                Sales
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-700 uppercase">
                                Adjustments
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-700 uppercase">
                                Cash in Hand
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-700 uppercase">
                                Net Profit
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-slate-700 uppercase">
                                Actions
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                        {allDates.map(({ date, isPast, isToday, isFuture }) => {
                            const record = recordsMap.get(date);
                            const hasRecord = !!record;

                            return (
                                <tr
                                    key={date}
                                    className={`transition-colors ${
                                        hasRecord
                                            ? "hover:bg-slate-50"
                                            : isFuture
                                            ? "bg-slate-50/50"
                                            : "bg-amber-50/30"
                                    }`}
                                >
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex items-center gap-2">
                                            <Calendar
                                                className={`h-4 w-4 ${
                                                    hasRecord
                                                        ? "text-slate-500"
                                                        : isFuture
                                                        ? "text-slate-300"
                                                        : "text-amber-500"
                                                }`}
                                            />
                                            <span
                                                className={`text-sm font-medium ${
                                                    hasRecord
                                                        ? "text-slate-900"
                                                        : isFuture
                                                        ? "text-slate-400"
                                                        : "text-slate-700"
                                                }`}
                                            >
                                                {new Date(
                                                    date
                                                ).toLocaleDateString("en-GB", {
                                                    weekday: "short",
                                                    year: "numeric",
                                                    month: "short",
                                                    day: "numeric",
                                                })}
                                            </span>
                                            {isToday && (
                                                <span className="px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-700 rounded-full">
                                                    Today
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        {hasRecord ? (
                                            <span className="text-sm font-bold text-emerald-600">
                                                ৳
                                                {record.totalSales.toLocaleString()}
                                            </span>
                                        ) : (
                                            <span className="text-sm text-slate-400">
                                                —
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        {hasRecord ? (
                                            <span
                                                className={`text-sm font-semibold ${
                                                    record.totalAdjustments >= 0
                                                        ? "text-purple-600"
                                                        : "text-red-600"
                                                }`}
                                            >
                                                ৳
                                                {record.totalAdjustments.toLocaleString()}
                                            </span>
                                        ) : (
                                            <span className="text-sm text-slate-400">
                                                —
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        {hasRecord ? (
                                            <span className="text-sm font-semibold text-amber-600">
                                                ৳
                                                {record.cashInHand.toLocaleString()}
                                            </span>
                                        ) : (
                                            <span className="text-sm text-slate-400">
                                                —
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        {hasRecord ? (
                                            <span
                                                className={`text-sm font-bold ${
                                                    (record.netProfit || 0) >= 0
                                                        ? "text-emerald-600"
                                                        : "text-red-600"
                                                }`}
                                            >
                                                ৳
                                                {(
                                                    record.netProfit || 0
                                                ).toLocaleString()}
                                            </span>
                                        ) : (
                                            <span className="text-sm text-slate-400">
                                                —
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        {hasRecord ? (
                                            <div className="flex items-center gap-2">
                                                <Link
                                                    href={`/sales/view?id=${record.id}`}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                                                    title="View Details"
                                                >
                                                    <Eye className="h-4 w-4" />
                                                    View
                                                </Link>
                                                <button
                                                    onClick={() =>
                                                        onPrint(record)
                                                    }
                                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-purple-600 hover:text-purple-700 hover:bg-purple-50 rounded-lg transition-colors"
                                                    title="Print"
                                                >
                                                    <Printer className="h-4 w-4" />
                                                    Print
                                                </button>
                                                <button
                                                    onClick={() =>
                                                        onDelete(record.id)
                                                    }
                                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                                                    title="Delete"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                    Delete
                                                </button>
                                            </div>
                                        ) : isPast ? (
                                            <Link
                                                href={`/sales/add?date=${date}`}
                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-amber-600 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition-colors"
                                                title="Add Record"
                                            >
                                                <Plus className="h-4 w-4" />
                                                Add Record
                                            </Link>
                                        ) : (
                                            <span className="text-xs text-slate-400">
                                                —
                                            </span>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
