import React, { memo } from "react";
import { FileText, Calendar, Package, Eye, Trash2 } from "lucide-react";

interface Purchase {
    id: number;
    created_at: string;
    subtotal: number;
    discount: number;
    total: number;
    due: number;
    payment_status: "paid" | "due";
    supplier?: {
        id: number;
        name: string;
        phone: string;
    };
    purchase_products?: Array<{
        id: number;
        quantity: number;
    }>;
}

interface Supplier {
    id: number;
    name: string;
    category: string;
}

interface PurchaseTableProps {
    purchases: Purchase[];
    loading: boolean;
    userRole: string | null;
    suppliers: Supplier[];
    selectedSupplier: string;
    onSupplierChange: (supplierId: string) => void;
    onViewDetails: (purchase: Purchase) => void;
    onDelete: (purchaseId: number) => void;
}

const PurchaseTable = memo(function PurchaseTable({
    purchases,
    loading,
    userRole,
    suppliers,
    selectedSupplier,
    onSupplierChange,
    onViewDetails,
    onDelete,
}: PurchaseTableProps) {
    if (loading) {
        return (
            <div className="bg-white rounded-xl border border-slate-200 p-8">
                <div className="flex items-center justify-center gap-3">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
                    <p className="text-slate-500 text-sm">
                        Loading purchases...
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            {/* Header with Filter */}
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-slate-800">
                    Recent Purchases
                </h2>
                <div className="flex items-center gap-2">
                    <select
                        value={selectedSupplier}
                        onChange={(e) => onSupplierChange(e.target.value)}
                        className="rounded-xl border-0 bg-slate-100/80 px-4 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/50 transition-all"
                    >
                        <option value="">All Suppliers</option>
                        {suppliers.map((supplier) => (
                            <option
                                key={supplier.id}
                                value={supplier.id.toString()}
                            >
                                {supplier.name}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {purchases.length === 0 ? (
                <div className="p-12 text-center">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-slate-100 mb-3">
                        <Package className="h-6 w-6 text-slate-400" />
                    </div>
                    <p className="text-slate-700 font-medium">
                        No purchases found
                    </p>
                    <p className="text-slate-500 text-sm mt-1">
                        Try adjusting your filter or create a new purchase
                    </p>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-slate-50">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">
                                    Purchase ID
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">
                                    Date
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">
                                    Supplier
                                </th>
                                <th className="px-4 py-3 text-right text-xs font-medium text-slate-600 uppercase tracking-wider">
                                    Total
                                </th>
                                <th className="px-4 py-3 text-right text-xs font-medium text-slate-600 uppercase tracking-wider">
                                    Due
                                </th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-slate-600 uppercase tracking-wider">
                                    Status
                                </th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-slate-600 uppercase tracking-wider">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {purchases.map((purchase) => (
                                <tr
                                    key={purchase.id}
                                    className="hover:bg-slate-50 transition-colors"
                                >
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            <FileText className="h-4 w-4 text-slate-400" />
                                            <span className="font-medium text-slate-800">
                                                PO-
                                                {purchase.id
                                                    .toString()
                                                    .padStart(6, "0")}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-2 text-slate-600">
                                            <Calendar className="h-4 w-4 text-slate-400" />
                                            <span className="text-sm">
                                                {new Date(
                                                    purchase.created_at
                                                ).toLocaleDateString("en-GB")}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="text-slate-800 font-medium">
                                            {purchase.supplier?.name || "N/A"}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <span className="font-bold text-slate-800">
                                            ৳
                                            {Number(
                                                purchase.total || 0
                                            ).toLocaleString("en-BD", {
                                                minimumFractionDigits: 2,
                                            })}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <span
                                            className={`font-semibold ${
                                                purchase.payment_status ===
                                                "paid"
                                                    ? "text-slate-400"
                                                    : "text-red-600"
                                            }`}
                                        >
                                            ৳
                                            {Number(
                                                purchase.due || 0
                                            ).toLocaleString("en-BD", {
                                                minimumFractionDigits: 2,
                                            })}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex justify-center">
                                            {purchase.payment_status ===
                                            "paid" ? (
                                                <span className="text-sm font-semibold text-emerald-600">
                                                    Paid
                                                </span>
                                            ) : (
                                                <span className="text-sm font-semibold text-amber-600">
                                                    Due
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-center gap-1">
                                            <button
                                                onClick={() =>
                                                    onViewDetails(purchase)
                                                }
                                                className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                title="View Details"
                                            >
                                                <Eye className="h-4 w-4" />
                                            </button>
                                            {userRole === "Owner" && (
                                                <button
                                                    onClick={() =>
                                                        onDelete(purchase.id)
                                                    }
                                                    className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                                    title="Delete"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
});

export default PurchaseTable;
