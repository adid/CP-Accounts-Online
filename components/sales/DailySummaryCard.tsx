import React from "react";

interface DailySummaryProps {
    totalSales: number;
    totalCredits: number;
    totalDebits: number;
    netAdjustment: number;
    totalSupplierPayments?: number;
    cashInHand: number;
    netProfit: number;
}

export const DailySummaryCard: React.FC<DailySummaryProps> = ({
    totalSales,
    totalCredits,
    totalDebits,
    netAdjustment,
    totalSupplierPayments = 0,
    cashInHand,
    netProfit,
}) => {
    return (
        <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl p-6 border border-slate-200">
            <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                <span className="inline-block w-1 h-6 bg-red-500 rounded"></span>
                Daily Summary
            </h3>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <SummaryItem
                    label="Total Sales"
                    value={totalSales}
                    color="text-emerald-600"
                    bgColor="bg-emerald-50"
                />
                <SummaryItem
                    label="Total Credits"
                    value={totalCredits}
                    color="text-emerald-600"
                    bgColor="bg-emerald-50"
                />
                <SummaryItem
                    label="Total Debits"
                    value={totalDebits}
                    color="text-red-600"
                    bgColor="bg-red-50"
                />
                <SummaryItem
                    label="Net Adjustment"
                    value={netAdjustment}
                    color={
                        netAdjustment >= 0 ? "text-purple-600" : "text-red-600"
                    }
                    bgColor={netAdjustment >= 0 ? "bg-purple-50" : "bg-red-50"}
                />
                {totalSupplierPayments > 0 && (
                    <SummaryItem
                        label="Supplier Payments"
                        value={totalSupplierPayments}
                        color="text-orange-600"
                        bgColor="bg-orange-50"
                    />
                )}
                <SummaryItem
                    label="Cash in Hand"
                    value={cashInHand}
                    color="text-amber-600"
                    bgColor="bg-amber-50"
                />
                <SummaryItem
                    label="Net Profit"
                    value={netProfit}
                    color={
                        netProfit >= 0 ? "text-emerald-600" : "text-rose-600"
                    }
                    bgColor={netProfit >= 0 ? "bg-emerald-50" : "bg-rose-50"}
                    isHighlight
                />
            </div>
        </div>
    );
};

interface SummaryItemProps {
    label: string;
    value: number;
    color: string;
    bgColor: string;
    isHighlight?: boolean;
}

const SummaryItem: React.FC<SummaryItemProps> = ({
    label,
    value,
    color,
    bgColor,
    isHighlight = false,
}) => {
    return (
        <div
            className={`${bgColor} rounded-xl p-4 ${
                isHighlight
                    ? "border-2 border-current ring-2 ring-offset-2"
                    : ""
            }`}
        >
            <div className="text-xs font-medium text-slate-600 mb-1">
                {label}
            </div>
            <div className={`text-xl font-bold ${color}`}>
                ৳{value.toLocaleString()}
            </div>
        </div>
    );
};
