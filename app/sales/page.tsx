"use client";

import React, { useState, useEffect } from "react";
import LayoutWrapper from "@/components/LayoutWrapper";
import { DailySalesRecord, InventoryItem } from "@/types/sales";
import axios from "@/lib/axios";
import { AlertCircle, FileText, BarChart3, RefreshCw } from "lucide-react";
import { generatePrintWindow } from "@/components/sales/PrintableReceipt";
import { DailySalesEntryForm } from "@/components/sales/DailySalesEntryForm";
import { MonthlySummaryView } from "@/components/sales/MonthlySummaryView";
import { Toaster, toast } from "react-hot-toast";

export default function DailySalesPage() {
    const [activeWindow, setActiveWindow] = useState<"daily" | "monthly">(
        "daily"
    );
    const [salesRecords, setSalesRecords] = useState<DailySalesRecord[]>([]);
    const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
    const [filterMonth, setFilterMonth] = useState(
        new Date().toISOString().slice(0, 7)
    );
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Fetch inventory and sales data on component mount
    useEffect(() => {
        fetchInventory();
        fetchSalesRecords();
    }, []);

    const fetchInventory = async () => {
        try {
            const response = await axios.get("/inventory");
            // Check if response has the expected structure
            if (
                response.data &&
                response.data.data &&
                Array.isArray(response.data.data)
            ) {
                const transformedInventory: InventoryItem[] =
                    response.data.data.map((item: any) => ({
                        id: item.product_id.toString(),
                        name: item.product_name,
                        category: item.category,
                        current_stock: item.current_stock,
                        unit: item.unit,
                        price_per_unit: item.selling_price,
                    }));
                setInventoryItems(transformedInventory);
            } else {
                console.error(
                    "Unexpected inventory API response structure:",
                    response.data
                );
                toast.error("Failed to load inventory data");
            }
        } catch (err: any) {
            console.error("Failed to fetch inventory:", err);
            if (err.response?.status === 401) {
                toast.error("Authentication required. Please log in again.");
            } else {
                toast.error("Failed to load inventory data");
            }
        }
    };

    const fetchSalesRecords = async () => {
        try {
            setLoading(true);
            const response = await axios.get("/sales");

            // Check if response is an array
            if (Array.isArray(response.data)) {
                const transformedRecords: DailySalesRecord[] =
                    response.data.map((record: any) => {
                        // Handle date format - ensure it's YYYY-MM-DD string
                        let dateStr = record.date;
                        if (typeof dateStr === "object" && dateStr !== null) {
                            dateStr = new Date(dateStr)
                                .toISOString()
                                .split("T")[0];
                        } else if (
                            typeof dateStr === "string" &&
                            dateStr.includes("T")
                        ) {
                            dateStr = dateStr.split("T")[0];
                        }

                        return {
                            id: record.id.toString(),
                            date: dateStr,
                            products:
                                record.sales_items?.map((item: any) => ({
                                    productId: item.product_id.toString(),
                                    productName:
                                        item.product?.name || "Unknown Product",
                                    category:
                                        item.product?.category || "Unknown",
                                    openingStock: item.opening_stock,
                                    closingStock: item.closing_stock,
                                    quantitySold: item.quantity_sold,
                                    pricePerUnit: item.price_per_unit,
                                    revenue: item.revenue,
                                })) || [],
                            totalSales: parseFloat(record.total_sales) || 0,
                            adjustments:
                                record.adjustments?.map((adj: any) => ({
                                    id: adj.id.toString(),
                                    type: adj.type,
                                    // Convert backend 'in'/'out' to frontend 'credit'/'debit'
                                    transactionType:
                                        adj.transaction_type === "in"
                                            ? "credit"
                                            : "debit",
                                    description: adj.description,
                                    amount: parseFloat(adj.amount) || 0,
                                })) || [],
                            totalAdjustments:
                                record.adjustments?.reduce(
                                    (sum: number, adj: any) => {
                                        // Backend uses 'in'/'out'
                                        const isCredit =
                                            adj.transaction_type === "in";
                                        const amount =
                                            parseFloat(adj.amount) || 0;
                                        return isCredit
                                            ? sum + amount
                                            : sum - amount;
                                    },
                                    0
                                ) || 0,
                            cashInHand:
                                parseFloat(record.closing_cash) ||
                                parseFloat(record.cash_in_hand) ||
                                parseFloat(record.cash_income) ||
                                0,
                            netProfit: parseFloat(record.net_profit) || 0,
                            notes: record.notes,
                            createdAt: record.created_at,
                            updatedAt: record.updated_at,
                        };
                    });
                setSalesRecords(transformedRecords);
            } else {
                console.error(
                    "Unexpected sales API response structure:",
                    response.data
                );
                toast.error("Failed to load sales records");
            }
        } catch (err: any) {
            console.error("Failed to fetch sales records:", err);
            if (err.response?.status === 401) {
                toast.error("Authentication required. Please log in again.");
            } else {
                toast.error("Failed to load sales records");
            }
        } finally {
            setLoading(false);
        }
    };

    const handlePrint = (record: DailySalesRecord) => {
        generatePrintWindow(record);
    };

    return (
        <LayoutWrapper>
            <Toaster position="top-right" />
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">
                            Sales Management
                        </h1>
                        <p className="text-slate-500 text-sm mt-1">
                            Track daily sales and view monthly summaries
                        </p>
                    </div>
                    <button
                        onClick={fetchSalesRecords}
                        disabled={loading}
                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-red-500 to-red-600 rounded-xl hover:from-red-600 hover:to-red-700 shadow-md transition-all"
                    >
                        <RefreshCw
                            className={`h-4 w-4 ${
                                loading ? "animate-spin" : ""
                            }`}
                        />
                        Refresh
                    </button>
                </div>

                {error && (
                    <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3">
                        <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
                        <span className="text-red-700 text-sm">{error}</span>
                    </div>
                )}

                {/* Tab Navigation */}
                <div className="bg-white rounded-xl border border-slate-200 p-1.5 inline-flex">
                    <button
                        onClick={() => setActiveWindow("daily")}
                        className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                            activeWindow === "daily"
                                ? "bg-gradient-to-r from-red-500 to-red-600 text-white shadow-md"
                                : "text-slate-600 hover:text-slate-800 hover:bg-slate-50"
                        }`}
                    >
                        <FileText className="h-4 w-4" />
                        Daily Sales Entry
                    </button>
                    <button
                        onClick={() => setActiveWindow("monthly")}
                        className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                            activeWindow === "monthly"
                                ? "bg-gradient-to-r from-red-500 to-red-600 text-white shadow-md"
                                : "text-slate-600 hover:text-slate-800 hover:bg-slate-50"
                        }`}
                    >
                        <BarChart3 className="h-4 w-4" />
                        Monthly Summary
                    </button>
                </div>

                {activeWindow === "daily" && (
                    <DailySalesEntryForm
                        inventoryItems={inventoryItems}
                        salesRecords={salesRecords}
                        onSave={fetchSalesRecords}
                        loading={loading}
                    />
                )}

                {activeWindow === "monthly" && (
                    <MonthlySummaryView
                        salesRecords={salesRecords}
                        filterMonth={filterMonth}
                        setFilterMonth={setFilterMonth}
                        onPrint={handlePrint}
                        onRefresh={fetchSalesRecords}
                        loading={loading}
                    />
                )}
            </div>
        </LayoutWrapper>
    );
}
