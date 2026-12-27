"use client";

import React, { useMemo } from "react";
import { DailySalesRecord } from "@/types/sales";
import { MonthlySummaryCards, DailySalesTable } from "./MonthlySummary";

interface MonthlySummaryViewProps {
    salesRecords: DailySalesRecord[];
    filterMonth: string;
    setFilterMonth: (month: string) => void;
    onPrint: (record: DailySalesRecord) => void;
    onRefresh: () => void;
    loading: boolean;
}

export const MonthlySummaryView: React.FC<MonthlySummaryViewProps> = ({
    salesRecords,
    filterMonth,
    setFilterMonth,
    onPrint,
    onRefresh,
    loading,
}) => {
    // Filter and calculate monthly totals
    const { filteredRecords, monthTotals } = useMemo(() => {
        const filtered = salesRecords
            .filter((r) => r.date.startsWith(filterMonth))
            .sort(
                (a, b) =>
                    new Date(b.date).getTime() - new Date(a.date).getTime()
            );

        const totals = filtered.reduce(
            (acc, record) => {
                const credits = record.adjustments
                    .filter((a) => a.transactionType === "credit")
                    .reduce((sum, a) => sum + a.amount, 0);

                const debits = record.adjustments
                    .filter((a) => a.transactionType === "debit")
                    .reduce((sum, a) => sum + a.amount, 0);

                return {
                    sales: acc.sales + record.totalSales,
                    credits: acc.credits + credits,
                    debits: acc.debits + debits,
                    cashInHand: acc.cashInHand + record.cashInHand,
                    netProfit: acc.netProfit + record.netProfit,
                };
            },
            {
                sales: 0,
                credits: 0,
                debits: 0,
                cashInHand: 0,
                netProfit: 0,
            }
        );

        return { filteredRecords: filtered, monthTotals: totals };
    }, [salesRecords, filterMonth]);

    const handleDelete = async (recordId: string) => {
        if (
            !confirm(
                "Are you sure you want to delete this sales record? This action cannot be undone."
            )
        ) {
            return;
        }

        try {
            const axios = (await import("@/lib/axios")).default;
            await axios.delete(`/sales/${recordId}`);
            onRefresh();
        } catch (err: any) {
            console.error("Failed to delete sales record:", err);
            alert(
                err.response?.data?.message || "Failed to delete sales record"
            );
        }
    };

    return (
        <div className="space-y-6">
            {/* Month Filter */}
            <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-lg font-semibold text-slate-800">
                            Monthly Summary
                        </h2>
                        <p className="text-sm text-slate-500 mt-0.5">
                            View and analyze monthly sales data
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <input
                            type="month"
                            value={filterMonth}
                            onChange={(e) => setFilterMonth(e.target.value)}
                            max={new Date().toISOString().slice(0, 7)}
                            className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 transition-all"
                        />
                    </div>
                </div>
            </div>

            {/* Summary Cards */}
            <MonthlySummaryCards monthTotals={monthTotals} />

            {/* Daily Records Table */}
            <DailySalesTable
                records={filteredRecords}
                filterMonth={filterMonth}
                onPrint={onPrint}
                onDelete={handleDelete}
            />

            {/* Summary Stats */}
            {filteredRecords.length > 0 && (
                <div className="bg-white rounded-xl border border-slate-200 p-5">
                    <h3 className="text-lg font-semibold text-slate-800 mb-4">
                        Monthly Statistics
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="p-4 bg-slate-50 rounded-xl">
                            <div className="text-xs text-slate-500 mb-1">
                                Days Recorded
                            </div>
                            <div className="text-2xl font-bold text-slate-800">
                                {filteredRecords.length}
                            </div>
                        </div>
                        <div className="p-4 bg-slate-50 rounded-xl">
                            <div className="text-xs text-slate-500 mb-1">
                                Avg Daily Sales
                            </div>
                            <div className="text-2xl font-bold text-emerald-600">
                                ৳
                                {(
                                    monthTotals.sales / filteredRecords.length
                                ).toLocaleString(undefined, {
                                    maximumFractionDigits: 0,
                                })}
                            </div>
                        </div>
                        <div className="p-4 bg-slate-50 rounded-xl">
                            <div className="text-xs text-slate-500 mb-1">
                                Avg Daily Profit
                            </div>
                            <div
                                className={`text-2xl font-bold ${
                                    monthTotals.netProfit /
                                        filteredRecords.length >=
                                    0
                                        ? "text-emerald-600"
                                        : "text-red-600"
                                }`}
                            >
                                ৳
                                {(
                                    monthTotals.netProfit /
                                    filteredRecords.length
                                ).toLocaleString(undefined, {
                                    maximumFractionDigits: 0,
                                })}
                            </div>
                        </div>
                        <div className="p-4 bg-slate-50 rounded-xl">
                            <div className="text-xs text-slate-500 mb-1">
                                Profit Margin
                            </div>
                            <div
                                className={`text-2xl font-bold ${
                                    (monthTotals.netProfit /
                                        monthTotals.sales) *
                                        100 >=
                                    0
                                        ? "text-emerald-600"
                                        : "text-red-600"
                                }`}
                            >
                                {(
                                    (monthTotals.netProfit /
                                        monthTotals.sales) *
                                    100
                                ).toFixed(1)}
                                %
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
