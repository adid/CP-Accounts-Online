import React, { memo } from "react";
import { Building2, Eye, CreditCard, History, AlertCircle } from "lucide-react";

interface Supplier {
    id: number;
    name: string;
    category: string;
    dues: number;
}

interface SupplierDuesProps {
    suppliers: Supplier[];
    loading: boolean;
    onViewPurchases: (supplierId: number) => void;
    onViewPaymentHistory: (supplierId: number) => void;
    onMakePayment: (
        supplierId: number,
        supplierName: string,
        totalDue: number
    ) => void;
}

const SupplierDues = memo(function SupplierDues({
    suppliers,
    loading,
    onViewPurchases,
    onViewPaymentHistory,
    onMakePayment,
}: SupplierDuesProps) {
    // Filter suppliers with dues > 0
    const suppliersWithDues = suppliers.filter((s) => Number(s.dues || 0) > 0);

    if (loading) {
        return (
            <div className="bg-white rounded-xl border border-slate-200 p-8">
                <div className="flex items-center justify-center gap-3">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
                    <p className="text-slate-500 text-sm">
                        Loading supplier dues...
                    </p>
                </div>
            </div>
        );
    }

    if (suppliersWithDues.length === 0) {
        return (
            <div className="bg-white rounded-xl border border-slate-200 p-8">
                <div className="text-center">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-100 mb-3">
                        <Building2 className="h-6 w-6 text-emerald-600" />
                    </div>
                    <p className="text-slate-700 font-medium">
                        No outstanding dues
                    </p>
                    <p className="text-slate-500 text-sm mt-1">
                        All suppliers have been paid
                    </p>
                </div>
            </div>
        );
    }

    const totalOutstanding = suppliersWithDues.reduce(
        (sum, s) => sum + Number(s.dues || 0),
        0
    );

    return (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <AlertCircle className="h-5 w-5 text-amber-500" />
                    <h2 className="text-lg font-semibold text-slate-800">
                        Supplier Dues
                    </h2>
                </div>
                <div className="text-right">
                    <p className="text-xs text-slate-500">Total Outstanding</p>
                    <p className="text-lg font-bold text-red-600">
                        ৳
                        {totalOutstanding.toLocaleString("en-BD", {
                            minimumFractionDigits: 2,
                        })}
                    </p>
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full">
                    <thead className="bg-slate-50">
                        <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">
                                Supplier
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">
                                Category
                            </th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-slate-600 uppercase tracking-wider">
                                Due Amount
                            </th>
                            <th className="px-4 py-3 text-center text-xs font-medium text-slate-600 uppercase tracking-wider">
                                Actions
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {suppliersWithDues.map((supplier) => (
                            <tr
                                key={supplier.id}
                                className="hover:bg-slate-50 transition-colors"
                            >
                                <td className="px-4 py-3">
                                    <div className="flex items-center gap-2">
                                        <div className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center">
                                            <Building2 className="h-4 w-4 text-slate-500" />
                                        </div>
                                        <span className="font-medium text-slate-800">
                                            {supplier.name}
                                        </span>
                                    </div>
                                </td>
                                <td className="px-4 py-3">
                                    <span className="text-sm font-medium text-slate-800">
                                        {supplier.category}
                                    </span>
                                </td>
                                <td className="px-4 py-3 text-right">
                                    <span className="font-bold text-red-600">
                                        ৳
                                        {Number(
                                            supplier.dues || 0
                                        ).toLocaleString("en-BD", {
                                            minimumFractionDigits: 2,
                                        })}
                                    </span>
                                </td>
                                <td className="px-4 py-3">
                                    <div className="flex items-center justify-center gap-2">
                                        <button
                                            onClick={() =>
                                                onViewPurchases(supplier.id)
                                            }
                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                            title="View Purchases"
                                        >
                                            <Eye className="h-3.5 w-3.5" />
                                            <span>Purchases</span>
                                        </button>
                                        <button
                                            onClick={() =>
                                                onViewPaymentHistory(
                                                    supplier.id
                                                )
                                            }
                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                            title="Payment History"
                                        >
                                            <History className="h-3.5 w-3.5" />
                                            <span>History</span>
                                        </button>
                                        <button
                                            onClick={() =>
                                                onMakePayment(
                                                    supplier.id,
                                                    supplier.name,
                                                    Number(supplier.dues || 0)
                                                )
                                            }
                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                                            title="Make Payment"
                                        >
                                            <CreditCard className="h-3.5 w-3.5" />
                                            <span>Pay</span>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
});

export default SupplierDues;
