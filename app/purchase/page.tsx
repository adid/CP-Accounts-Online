"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Toaster } from "react-hot-toast";
import LayoutWrapper from "@/components/LayoutWrapper";
import { useAuthContext } from "@/context/AuthProvider";
import { usePurchases } from "@/components/purchase/usePurchases";
import PurchaseTable from "@/components/purchase/PurchaseTable";
import PurchaseDetailsModal from "@/components/purchase/PurchaseDetailsModal";
import SupplierDues from "@/components/purchase/SupplierDues";
import PurchaseDuesModal from "@/components/purchase/PurchaseDuesModal";
import PaymentModal from "@/components/purchase/PaymentModal";
import PaymentHistoryModal from "@/components/purchase/PaymentHistoryModal";

export default function PurchasePage() {
    const router = useRouter();
    const { authToken, isLoading: authLoading, user } = useAuthContext();
    const [selectedPurchase, setSelectedPurchase] = useState<any>(null);
    const [selectedSupplierForDues, setSelectedSupplierForDues] = useState<{
        id: number;
        name: string;
    } | null>(null);
    const [selectedSupplierForPayment, setSelectedSupplierForPayment] =
        useState<{
            id: number;
            name: string;
            totalDue: number;
        } | null>(null);
    const [selectedSupplierForHistory, setSelectedSupplierForHistory] =
        useState<{
            id: number;
            name: string;
        } | null>(null);

    const {
        purchases,
        suppliers,
        loading,
        selectedSupplier,
        setSelectedSupplier,
        deletePurchase,
        refetchPurchases,
    } = usePurchases(authToken, authLoading);

    const handleViewPurchases = (supplierId: number) => {
        const supplier = suppliers.find((s) => s.id === supplierId);
        if (supplier) {
            setSelectedSupplierForDues({ id: supplierId, name: supplier.name });
        }
    };

    const handleViewPaymentHistory = (supplierId: number) => {
        const supplier = suppliers.find((s) => s.id === supplierId);
        if (supplier) {
            setSelectedSupplierForHistory({
                id: supplierId,
                name: supplier.name,
            });
        }
    };

    const handleMakePayment = (
        supplierId: number,
        supplierName: string,
        totalDue: number
    ) => {
        setSelectedSupplierForPayment({
            id: supplierId,
            name: supplierName,
            totalDue,
        });
    };

    const handlePaymentSuccess = () => {
        refetchPurchases();
    };

    // Filter purchases by supplier
    const filteredPurchases = useMemo(() => {
        if (!selectedSupplier) return purchases;
        return purchases.filter(
            (p) => p.supplier_id.toString() === selectedSupplier
        );
    }, [purchases, selectedSupplier]);

    if (loading || authLoading) {
        return (
            <LayoutWrapper>
                <div className="flex items-center justify-center min-h-96">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
                </div>
            </LayoutWrapper>
        );
    }

    return (
        <LayoutWrapper>
            <Toaster position="top-right" />
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <h1 className="text-2xl font-bold text-slate-800">
                        Purchase Management
                    </h1>
                    <button
                        onClick={() => router.push("/purchase/inbound")}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-500 to-red-600 text-white px-5 py-2.5 text-sm font-medium hover:from-red-600 hover:to-red-700 shadow-md transition-all"
                    >
                        <Plus className="h-4 w-4" />
                        New Purchase
                    </button>
                </div>

                {/* Supplier Dues Section */}
                <SupplierDues
                    suppliers={suppliers}
                    loading={loading}
                    onViewPurchases={handleViewPurchases}
                    onViewPaymentHistory={handleViewPaymentHistory}
                    onMakePayment={handleMakePayment}
                />

                {/* Purchase Table */}
                <PurchaseTable
                    purchases={filteredPurchases}
                    loading={loading}
                    userRole={user?.role || null}
                    suppliers={suppliers}
                    selectedSupplier={selectedSupplier}
                    onSupplierChange={setSelectedSupplier}
                    onViewDetails={setSelectedPurchase}
                    onDelete={deletePurchase}
                />

                {/* Modals */}
                {selectedPurchase && (
                    <PurchaseDetailsModal
                        purchase={selectedPurchase}
                        onClose={() => setSelectedPurchase(null)}
                    />
                )}

                {selectedSupplierForDues && (
                    <PurchaseDuesModal
                        supplierId={selectedSupplierForDues.id}
                        supplierName={selectedSupplierForDues.name}
                        onClose={() => setSelectedSupplierForDues(null)}
                    />
                )}

                {selectedSupplierForPayment && (
                    <PaymentModal
                        supplierId={selectedSupplierForPayment.id}
                        supplierName={selectedSupplierForPayment.name}
                        totalDue={selectedSupplierForPayment.totalDue}
                        onClose={() => setSelectedSupplierForPayment(null)}
                        onPaymentSuccess={handlePaymentSuccess}
                    />
                )}

                {selectedSupplierForHistory && (
                    <PaymentHistoryModal
                        supplierId={selectedSupplierForHistory.id}
                        supplierName={selectedSupplierForHistory.name}
                        onClose={() => setSelectedSupplierForHistory(null)}
                    />
                )}
            </div>
        </LayoutWrapper>
    );
}
