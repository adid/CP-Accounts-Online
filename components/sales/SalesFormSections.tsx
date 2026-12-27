import React, { useMemo } from "react";
import { Plus, X } from "lucide-react";
import { DailySalesItem, SalesAdjustment, InventoryItem } from "@/types/sales";

interface ProductSalesFormProps {
    inventoryItems: InventoryItem[];
    onUpdate: (
        productId: string,
        field: keyof DailySalesItem,
        value: any
    ) => void;
    salesData: Map<string, DailySalesItem>;
    totalSales: number;
    isReadOnly?: boolean;
}

export const ProductSalesForm: React.FC<ProductSalesFormProps> = ({
    inventoryItems,
    onUpdate,
    salesData,
    totalSales,
    isReadOnly = false,
}) => {
    // Sort items by ID and group by category
    const categorizedItems = useMemo(() => {
        // Sort by numeric ID
        const sortedItems = [...inventoryItems].sort((a, b) => {
            const idA = parseInt(a.id, 10) || 0;
            const idB = parseInt(b.id, 10) || 0;
            return idA - idB;
        });

        // Group by category
        const grouped = new Map<string, InventoryItem[]>();
        sortedItems.forEach((item) => {
            const category = item.category || "Uncategorized";
            if (!grouped.has(category)) {
                grouped.set(category, []);
            }
            grouped.get(category)!.push(item);
        });

        return grouped;
    }, [inventoryItems]);

    // Calculate category totals
    const getCategoryTotal = (items: InventoryItem[]) => {
        return items.reduce((sum, item) => {
            const salesItem = salesData.get(item.id);
            return sum + (salesItem?.revenue || 0);
        }, 0);
    };

    return (
        <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-slate-900">
                    Sales (Inventory Updates)
                </h3>
                <div className="text-sm text-slate-600">
                    All inventory items displayed automatically
                </div>
            </div>

            <div className="space-y-6">
                {Array.from(categorizedItems.entries()).map(
                    ([category, items]) => {
                        const categoryTotal = getCategoryTotal(items);

                        return (
                            <div key={category} className="space-y-3">
                                {/* Category Header */}
                                <div className="flex items-center justify-between bg-slate-100 px-4 py-2 rounded-lg border border-slate-200">
                                    <h4 className="font-semibold text-slate-800">
                                        {category}
                                    </h4>
                                    <span className="text-sm font-medium text-emerald-600">
                                        Category Total: ৳
                                        {categoryTotal.toLocaleString()}
                                    </span>
                                </div>

                                {/* Category Items */}
                                {items.map((item) => {
                                    const salesItem = salesData.get(
                                        item.id
                                    ) || {
                                        productId: item.id,
                                        productName: item.name,
                                        category: item.category,
                                        openingStock: item.current_stock,
                                        closingStock: item.current_stock,
                                        quantitySold: 0,
                                        pricePerUnit: item.price_per_unit,
                                        revenue: 0,
                                    };

                                    return (
                                        <div
                                            key={item.id}
                                            className="p-3 border border-slate-200 rounded-xl bg-slate-50 ml-2"
                                        >
                                            <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
                                                <div className="md:col-span-2">
                                                    <label className="block text-xs font-medium text-slate-700 mb-1">
                                                        Product
                                                    </label>
                                                    <div className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm bg-white text-slate-900">
                                                        {item.name}
                                                    </div>
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-medium text-slate-700 mb-1">
                                                        Opening Stock
                                                    </label>
                                                    <input
                                                        type="number"
                                                        step="1"
                                                        value={Math.floor(
                                                            salesItem.openingStock
                                                        )}
                                                        readOnly
                                                        className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm bg-slate-100 text-slate-900"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-medium text-slate-700 mb-1">
                                                        Closing Stock
                                                    </label>
                                                    <input
                                                        type="number"
                                                        step="1"
                                                        value={Math.floor(
                                                            salesItem.closingStock
                                                        )}
                                                        onChange={(e) =>
                                                            onUpdate(
                                                                item.id,
                                                                "closingStock",
                                                                Math.floor(
                                                                    Number(
                                                                        e.target
                                                                            .value
                                                                    )
                                                                )
                                                            )
                                                        }
                                                        readOnly={isReadOnly}
                                                        className={`w-full rounded-lg border px-2 py-1.5 text-sm text-slate-900 ${
                                                            isReadOnly
                                                                ? "border-slate-300 bg-slate-100 cursor-not-allowed"
                                                                : "border-slate-300 focus:ring-2 focus:ring-red-500 focus:border-red-500"
                                                        }`}
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-medium text-slate-700 mb-1">
                                                        Qty Sold
                                                    </label>
                                                    <input
                                                        type="number"
                                                        value={Math.floor(
                                                            salesItem.quantitySold
                                                        )}
                                                        readOnly
                                                        className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm bg-slate-100 text-slate-900"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-medium text-slate-700 mb-1">
                                                        Price/Unit
                                                    </label>
                                                    <input
                                                        type="number"
                                                        step="0.01"
                                                        value={Number(
                                                            salesItem.pricePerUnit ||
                                                                0
                                                        ).toFixed(2)}
                                                        readOnly
                                                        className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm bg-slate-100 text-slate-900"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-medium text-slate-700 mb-1">
                                                        Revenue
                                                    </label>
                                                    <div className="w-full rounded-lg border border-emerald-200 px-2 py-1.5 text-sm bg-emerald-50 font-bold text-emerald-600">
                                                        ৳
                                                        {salesItem.revenue.toLocaleString()}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        );
                    }
                )}
            </div>

            <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex justify-between items-center">
                <span className="font-semibold text-slate-900">
                    Total Sales:
                </span>
                <span className="text-xl font-bold text-emerald-600">
                    ৳{totalSales.toLocaleString()}
                </span>
            </div>
        </div>
    );
};

interface AdjustmentsFormProps {
    adjustments: SalesAdjustment[];
    onAdd: () => void;
    onUpdate: (
        index: number,
        field: keyof SalesAdjustment,
        value: any,
        extraUpdates?: Partial<SalesAdjustment>
    ) => void;
    onRemove: (index: number) => void;
    totalCredits: number;
    totalDebits: number;
    netAdjustment: number;
    isReadOnly?: boolean;
}

export const AdjustmentsForm: React.FC<AdjustmentsFormProps> = ({
    adjustments,
    onAdd,
    onUpdate,
    onRemove,
    totalCredits,
    totalDebits,
    netAdjustment,
    isReadOnly = false,
}) => {
    // Define type options based on transaction type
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

    // Handle transaction type change - reset type to first valid option (atomic update)
    const handleTransactionTypeChange = (
        index: number,
        newTransactionType: "credit" | "debit"
    ) => {
        const defaultType =
            newTransactionType === "credit" ? "due_bill" : "expense";
        // Update both fields atomically using extraUpdates
        onUpdate(index, "transactionType", newTransactionType, {
            type: defaultType,
        });
    };

    return (
        <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-slate-900">
                    Adjustments & Expenses
                </h3>
                {!isReadOnly && (
                    <button
                        onClick={onAdd}
                        className="inline-flex items-center gap-2 px-3 py-2 bg-purple-600 text-white rounded-lg text-sm hover:bg-purple-700"
                    >
                        <Plus className="h-4 w-4" />
                        Add Entry
                    </button>
                )}
            </div>

            {adjustments.length === 0 ? (
                <div className="text-center py-6 text-slate-600 bg-slate-50 rounded-lg text-sm">
                    No adjustments or expenses recorded for this day.
                </div>
            ) : (
                <div className="space-y-3">
                    {adjustments.map((adjustment, index) => {
                        const typeOptions =
                            adjustment.transactionType === "credit"
                                ? creditTypes
                                : debitTypes;

                        return (
                            <div
                                key={adjustment.id}
                                className={`grid grid-cols-1 md:grid-cols-6 gap-3 p-3 border rounded-xl ${
                                    adjustment.transactionType === "credit"
                                        ? "border-emerald-200 bg-emerald-50/50"
                                        : "border-red-200 bg-red-50/50"
                                }`}
                            >
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">
                                        Credit/Debit
                                    </label>
                                    <select
                                        value={adjustment.transactionType}
                                        onChange={(e) =>
                                            handleTransactionTypeChange(
                                                index,
                                                e.target.value as
                                                    | "credit"
                                                    | "debit"
                                            )
                                        }
                                        disabled={isReadOnly}
                                        className={`w-full rounded-lg border px-2 py-1.5 text-sm font-medium ${
                                            isReadOnly
                                                ? "border-slate-300 bg-slate-100 cursor-not-allowed text-slate-900"
                                                : adjustment.transactionType ===
                                                  "credit"
                                                ? "border-emerald-400 bg-emerald-100 text-emerald-700 focus:ring-emerald-500"
                                                : "border-red-400 bg-red-100 text-red-700 focus:ring-red-500"
                                        }`}
                                    >
                                        <option value="credit">
                                            Credit (+)
                                        </option>
                                        <option value="debit">Debit (-)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">
                                        Type
                                    </label>
                                    <select
                                        value={adjustment.type}
                                        onChange={(e) =>
                                            onUpdate(
                                                index,
                                                "type",
                                                e.target
                                                    .value as SalesAdjustment["type"]
                                            )
                                        }
                                        disabled={isReadOnly}
                                        className={`w-full rounded-lg border px-2 py-1.5 text-sm text-slate-900 ${
                                            isReadOnly
                                                ? "border-slate-300 bg-slate-100 cursor-not-allowed"
                                                : "border-slate-300 focus:ring-2 focus:ring-red-500 focus:border-red-500"
                                        }`}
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
                                        value={adjustment.description}
                                        onChange={(e) =>
                                            onUpdate(
                                                index,
                                                "description",
                                                e.target.value
                                            )
                                        }
                                        readOnly={isReadOnly}
                                        className={`w-full rounded-lg border px-2 py-1.5 text-sm text-slate-900 ${
                                            isReadOnly
                                                ? "border-slate-300 bg-slate-100 cursor-not-allowed"
                                                : "border-slate-300 focus:ring-2 focus:ring-red-500 focus:border-red-500"
                                        }`}
                                        placeholder="e.g., Transportation, Customer payment"
                                    />
                                </div>
                                <div className="flex items-end gap-2">
                                    <div className="flex-1">
                                        <label className="block text-xs font-medium text-slate-700 mb-1">
                                            Amount
                                        </label>
                                        <input
                                            type="number"
                                            value={adjustment.amount}
                                            onChange={(e) =>
                                                onUpdate(
                                                    index,
                                                    "amount",
                                                    Number(e.target.value)
                                                )
                                            }
                                            readOnly={isReadOnly}
                                            className={`w-full rounded-lg border px-2 py-1.5 text-sm text-slate-900 ${
                                                isReadOnly
                                                    ? "border-slate-300 bg-slate-100 cursor-not-allowed"
                                                    : "border-slate-300 focus:ring-2 focus:ring-red-500 focus:border-red-500"
                                            }`}
                                            placeholder="Amount"
                                            min="0"
                                        />
                                    </div>
                                    {!isReadOnly && (
                                        <button
                                            onClick={() => onRemove(index)}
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

            <div className="mt-4 space-y-2">
                <div className="grid grid-cols-3 gap-4">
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
                                netAdjustment >= 0
                                    ? "text-purple-600"
                                    : "text-red-600"
                            }`}
                        >
                            ৳{netAdjustment.toLocaleString()}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
