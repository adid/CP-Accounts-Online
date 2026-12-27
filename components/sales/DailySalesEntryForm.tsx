"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
    Save,
    Loader2,
    Edit2,
    Calendar,
    CalendarOff,
    Eye,
    CheckCircle,
    ChevronDown,
    AlertCircle,
} from "lucide-react";
import {
    DailySalesRecord,
    DailySalesItem,
    SalesAdjustment,
    CreateSalesRequest,
    InventoryItem,
} from "@/types/sales";
import axios from "@/lib/axios";
import { ProductSalesForm } from "./SalesFormSections";
import { AdjustmentsForm } from "./SalesFormSections";
import { DailySummaryCard } from "./DailySummaryCard";
import Link from "next/link";

interface DailySalesEntryFormProps {
    inventoryItems: InventoryItem[];
    salesRecords: DailySalesRecord[];
    onSave: () => void;
    loading: boolean;
}

export const DailySalesEntryForm: React.FC<DailySalesEntryFormProps> = ({
    inventoryItems,
    salesRecords,
    onSave,
    loading,
}) => {
    const [selectedDate, setSelectedDate] = useState(
        new Date().toISOString().split("T")[0],
    );
    const [salesData, setSalesData] = useState<Map<string, DailySalesItem>>(
        new Map(),
    );
    const [adjustments, setAdjustments] = useState<SalesAdjustment[]>([]);
    const [cashInHand, setCashInHand] = useState(0);
    const [notes, setNotes] = useState("");
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [supplierPayments, setSupplierPayments] = useState<any[]>([]);
    const [currentCashBalance, setCurrentCashBalance] = useState<number>(0);
    const [isEditMode, setIsEditMode] = useState(false);

    // Get user role from localStorage
    const userRole =
        typeof window !== "undefined"
            ? JSON.parse(localStorage.getItem("authUser") || "{}")?.role || null
            : null;

    // Check if record exists for selected date
    const existingRecord = salesRecords.find((r) => r.date === selectedDate);

    // Check if existing record is an off day
    const isOffDay =
        existingRecord?.notes?.toLowerCase().includes("[off day]") || false;

    // Determine if form should be read-only
    const isReadOnly = existingRecord && !isEditMode;

    // Calculate available dates for entry (consecutive missing dates within 1 week)
    const availableDates = useMemo(() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const dates: { date: string; label: string; isMissing: boolean }[] = [];

        // Get all recorded dates as a Set for quick lookup
        const recordedDates = new Set(salesRecords.map((r) => r.date));

        // Start from today and go back up to 7 days
        // Find consecutive missing dates from today backwards
        let consecutiveMissing = true;

        for (let i = 0; i <= 7; i++) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            const dateStr = date.toISOString().split("T")[0];
            const hasRecord = recordedDates.has(dateStr);

            if (i === 0) {
                // Today is always available
                dates.push({
                    date: dateStr,
                    label:
                        "Today - " +
                        date.toLocaleDateString("en-IN", {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                        }),
                    isMissing: !hasRecord,
                });
            } else if (consecutiveMissing && !hasRecord) {
                // Past date without record (consecutive missing)
                dates.push({
                    date: dateStr,
                    label:
                        date.toLocaleDateString("en-IN", {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                        }) + " (Missing)",
                    isMissing: true,
                });
            } else if (hasRecord) {
                // Found a recorded date, stop looking for missing dates
                consecutiveMissing = false;
            }
        }

        return dates;
    }, [salesRecords]);

    // Check if selected date is valid
    const isValidDate = availableDates.some((d) => d.date === selectedDate);

    // Fetch current cash balance from MyAccount and supplier payments
    useEffect(() => {
        const fetchData = async () => {
            // Fetch supplier payments
            try {
                const response = await axios.get(
                    `/accounts/supplier-payments`,
                    {
                        params: {
                            from_date: selectedDate,
                            to_date: selectedDate,
                        },
                    },
                );
                if (Array.isArray(response.data)) {
                    setSupplierPayments(response.data);
                }
            } catch (err) {
                console.error("Failed to fetch supplier payments:", err);
                setSupplierPayments([]);
            }

            // Fetch current cash balance from MyAccount
            try {
                const response = await axios.get("/accounts/my-account");
                if (
                    response.data &&
                    response.data.current_cash_balance !== undefined
                ) {
                    setCurrentCashBalance(
                        parseFloat(response.data.current_cash_balance) || 0,
                    );
                } else {
                    setCurrentCashBalance(0);
                }
            } catch (err) {
                console.error("Failed to fetch current cash balance:", err);
                setCurrentCashBalance(0);
            }
        };

        fetchData();
    }, [selectedDate]);

    // Initialize sales data with inventory items
    useEffect(() => {
        const newSalesData = new Map<string, DailySalesItem>();

        if (existingRecord) {
            // Load existing record
            existingRecord.products.forEach((product) => {
                newSalesData.set(product.productId, product);
            });
            setAdjustments(existingRecord.adjustments);
            setCashInHand(existingRecord.cashInHand);
            setNotes(existingRecord.notes || "");
            // Reset edit mode when changing to a date with existing record
            setIsEditMode(false);
        } else {
            // Initialize with empty data for new record
            setAdjustments([]);
            setCashInHand(0);
            setNotes("");
            setIsEditMode(false); // New records are always in edit mode by default
        }

        setSalesData(newSalesData);
        setSaveError(null);
    }, [selectedDate, existingRecord, inventoryItems]);

    // Calculate totals
    const totalSales = Array.from(salesData.values()).reduce(
        (sum, p) => sum + p.revenue,
        0,
    );

    const totalCredits = adjustments
        .filter((a) => a.transactionType === "credit")
        .reduce((sum, a) => sum + a.amount, 0);

    const totalDebits = adjustments
        .filter((a) => a.transactionType === "debit")
        .reduce((sum, a) => sum + a.amount, 0);

    const netAdjustment = totalCredits - totalDebits;
    const totalSupplierPayments = supplierPayments.reduce(
        (sum, p) => sum + parseFloat(p.amount || 0),
        0,
    );
    const netProfit = totalSales + netAdjustment - totalSupplierPayments;

    // Expected cash in hand: Opening Cash + Total Sales + Credits - Debits
    const expectedCashInHand = currentCashBalance + totalSales + netAdjustment;
    const cashInHandValid = Math.abs(cashInHand - expectedCashInHand) < 0.01;

    const handleUpdateSalesItem = (
        productId: string,
        field: keyof DailySalesItem,
        value: any,
    ) => {
        const newSalesData = new Map(salesData);
        const item = inventoryItems.find((i) => i.id === productId);

        if (!item) return;

        const existingData = newSalesData.get(productId) || {
            productId: item.id,
            productName: item.name,
            category: item.category,
            openingStock: item.current_stock,
            closingStock: item.current_stock,
            quantitySold: 0,
            pricePerUnit: item.price_per_unit,
            revenue: 0,
        };

        const updated = { ...existingData, [field]: value };

        // Auto-calculate quantity sold and revenue (use integer values for stock)
        if (field === "openingStock" || field === "closingStock") {
            const opening = Math.floor(
                field === "openingStock" ? value : updated.openingStock,
            );
            const closing = Math.floor(
                field === "closingStock" ? value : updated.closingStock,
            );
            updated.openingStock = opening;
            updated.closingStock = closing;
            updated.quantitySold = Math.max(0, opening - closing);
            updated.revenue = updated.quantitySold * updated.pricePerUnit;
        }

        if (field === "pricePerUnit") {
            updated.revenue = updated.quantitySold * value;
        }

        newSalesData.set(productId, updated);
        setSalesData(newSalesData);
    };

    const handleAddAdjustment = () => {
        setAdjustments([
            ...adjustments,
            {
                id: Date.now().toString(),
                type: "expense",
                transactionType: "debit",
                description: "",
                amount: 0,
            },
        ]);
    };

    const handleUpdateAdjustment = (
        index: number,
        field: keyof SalesAdjustment,
        value: any,
        extraUpdates?: Partial<SalesAdjustment>,
    ) => {
        setAdjustments((prev) => {
            const updated = [...prev];
            updated[index] = {
                ...updated[index],
                [field]: value,
                ...extraUpdates,
            };
            return updated;
        });
    };

    const handleRemoveAdjustment = (index: number) => {
        setAdjustments(adjustments.filter((_, i) => i !== index));
    };

    const handleSave = async () => {
        // Get only products with sales (non-zero quantity sold)
        const productsWithSales = Array.from(salesData.values()).filter(
            (item) => item.quantitySold > 0,
        );

        // Calculate closing cash: opening_cash + total_sales + credit - debit
        const openingCash = currentCashBalance;
        const closingCash =
            openingCash + totalSales + totalCredits - totalDebits;

        // Build request data matching SalesController store function
        const requestData = {
            date: selectedDate,
            opening_cash: openingCash,
            closing_cash: closingCash,

            // Sales items
            sales_items: productsWithSales.map((item) => ({
                product_id: Number(item.productId),
                quantity_sold: item.quantitySold,
                price_per_unit: item.pricePerUnit,
                revenue: item.revenue,
            })),
            total_sales: totalSales,

            // Adjustments with transaction_type (in/out)
            // Auto-correct invalid type/transactionType combinations
            adjustments:
                adjustments.length > 0
                    ? adjustments.map((a) => {
                          const transactionType =
                              a.transactionType === "credit" ? "in" : "out";
                          let type = a.type;

                          // Auto-correct invalid combinations
                          // due_bill must be 'in' (credit)
                          if (
                              type === "due_bill" &&
                              transactionType === "out"
                          ) {
                              type = "expense"; // Default to expense for debit
                          }
                          // expense, discount, payment, due must be 'out' (debit)
                          if (
                              [
                                  "expense",
                                  "discount",
                                  "payment",
                                  "due",
                              ].includes(type) &&
                              transactionType === "in"
                          ) {
                              type = "due_bill"; // Default to due_bill for credit
                          }

                          return {
                              type,
                              transaction_type: transactionType,
                              description: a.description,
                              amount: a.amount,
                          };
                      })
                    : [],

            debit: totalDebits,
            credit: totalCredits,

            notes: notes || null,
        };

        try {
            setSaving(true);
            setSaveError(null);

            console.log("Sending request data:", requestData);

            if (existingRecord) {
                await axios.put(`/sales/${existingRecord.id}`, requestData);
                alert("Daily sales record updated successfully!");
            } else {
                await axios.post("/sales", requestData);
                alert("Daily sales record saved successfully!");
            }

            onSave(); // Refresh data
            setIsEditMode(false); // Exit edit mode after successful save
        } catch (err: any) {
            console.error("Failed to save sales record:", err);
            console.log(
                "Response data:",
                JSON.stringify(err.response?.data, null, 2),
            );
            console.log(
                "Validation errors:",
                JSON.stringify(err.response?.data?.errors, null, 2),
            );
            console.log(
                "Request data sent:",
                JSON.stringify(requestData, null, 2),
            );
            setSaveError(
                err.response?.data?.message || "Failed to save sales record",
            );
        } finally {
            setSaving(false);
        }
    };

    // Handle marking day as off day
    const handleMarkOffDay = async () => {
        if (
            !confirm(
                "Are you sure you want to mark this day as an Off Day? No sales or expenses will be recorded.",
            )
        ) {
            return;
        }

        const openingCash = currentCashBalance;

        const requestData = {
            date: selectedDate,
            opening_cash: openingCash,
            closing_cash: openingCash, // Same as opening for off day
            sales_items: [],
            total_sales: 0,
            adjustments: [],
            debit: 0,
            credit: 0,
            notes: "[Off Day] " + (notes || "Shop was closed"),
        };

        try {
            setSaving(true);
            setSaveError(null);

            if (existingRecord) {
                await axios.put(`/sales/${existingRecord.id}`, requestData);
                alert("Day marked as Off Day successfully!");
            } else {
                await axios.post("/sales", requestData);
                alert("Day marked as Off Day successfully!");
            }

            onSave(); // Refresh data
            setIsEditMode(false);
        } catch (err: any) {
            console.error("Failed to mark off day:", err);
            setSaveError(
                err.response?.data?.message || "Failed to mark day as off day",
            );
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                    <div>
                        <h2 className="text-xl font-bold text-slate-900">
                            Daily Sales Entry
                        </h2>
                        <p className="text-sm text-slate-600 mt-1">
                            Record inventory updates and daily transactions
                        </p>
                    </div>

                    {/* Date Selector */}
                    <div className="relative">
                        <select
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            className="appearance-none bg-slate-100 border border-slate-200 rounded-xl px-4 py-2.5 pr-10 text-sm font-medium text-slate-800 focus:ring-2 focus:ring-red-500 focus:border-red-500 cursor-pointer"
                        >
                            {availableDates.map((d) => (
                                <option key={d.date} value={d.date}>
                                    {d.label}
                                </option>
                            ))}
                        </select>
                        <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
                    </div>
                </div>

                {/* Info banner for past dates */}
                {selectedDate !== new Date().toISOString().split("T")[0] &&
                    !existingRecord && (
                        <div className="mb-6 p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
                            <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                            <div>
                                <p className="text-sm font-medium text-amber-800">
                                    Adding record for a past date
                                </p>
                                <p className="text-xs text-amber-700 mt-1">
                                    You are adding a sales record for{" "}
                                    {new Date(selectedDate).toLocaleDateString(
                                        "en-IN",
                                        {
                                            weekday: "long",
                                            month: "long",
                                            day: "numeric",
                                            year: "numeric",
                                        },
                                    )}
                                    . Make sure the data is accurate.
                                </p>
                            </div>
                        </div>
                    )}

                {/* Show message when record exists */}
                {existingRecord ? (
                    <div className="text-center py-12">
                        <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-100 rounded-full mb-4">
                            <CheckCircle className="h-8 w-8 text-emerald-600" />
                        </div>
                        <h3 className="text-xl font-semibold text-slate-900 mb-2">
                            Sales Recorded for{" "}
                            {new Date(selectedDate).toLocaleDateString(
                                "en-IN",
                                {
                                    weekday: "long",
                                    year: "numeric",
                                    month: "long",
                                    day: "numeric",
                                },
                            )}
                        </h3>
                        {isOffDay ? (
                            <p className="text-slate-600 mb-6">
                                This day was marked as an Off Day.
                            </p>
                        ) : (
                            <div className="text-slate-600 mb-6">
                                <p>
                                    Total Sales:{" "}
                                    <span className="font-bold text-emerald-600">
                                        ৳
                                        {existingRecord.totalSales.toLocaleString()}
                                    </span>
                                </p>
                                <p>
                                    Cash in Hand:{" "}
                                    <span className="font-bold text-amber-600">
                                        ৳
                                        {existingRecord.cashInHand.toLocaleString()}
                                    </span>
                                </p>
                            </div>
                        )}
                        <Link
                            href={`/sales/view?id=${existingRecord.id}`}
                            className="inline-flex items-center gap-2 px-5 py-2.5 bg-linear-to-r from-blue-500 to-blue-600 text-white rounded-xl font-medium hover:from-blue-600 hover:to-blue-700 transition-all shadow-sm"
                        >
                            <Eye className="h-5 w-5" />
                            View Details
                        </Link>
                    </div>
                ) : (
                    <>
                        {saveError && (
                            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800">
                                <strong>Error:</strong> {saveError}
                            </div>
                        )}

                        {/* Current Cash Balance */}
                        <div className="mb-8">
                            <h3 className="text-lg font-semibold text-slate-900 mb-4">
                                Current Cash Balance
                            </h3>
                            <div className="p-4 border border-slate-200 bg-slate-50 rounded-xl">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-slate-600">
                                        Opening Cash (from MyAccount)
                                    </span>
                                    <span className="text-xl font-bold text-amber-600">
                                        ৳{currentCashBalance.toLocaleString()}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Sales Section */}
                        <ProductSalesForm
                            inventoryItems={inventoryItems}
                            onUpdate={handleUpdateSalesItem}
                            salesData={salesData}
                            totalSales={totalSales}
                            isReadOnly={false}
                        />

                        {/* Adjustments & Expenses Section */}
                        <AdjustmentsForm
                            adjustments={adjustments}
                            onAdd={handleAddAdjustment}
                            onUpdate={handleUpdateAdjustment}
                            onRemove={handleRemoveAdjustment}
                            totalCredits={totalCredits}
                            totalDebits={totalDebits}
                            netAdjustment={netAdjustment}
                            isReadOnly={false}
                        />

                        {/* Supplier Payments Section */}
                        {supplierPayments.length > 0 && (
                            <div className="mb-8">
                                <h3 className="text-lg font-semibold text-slate-900 mb-4">
                                    Supplier Payments (Auto-fetched)
                                </h3>
                                <div className="space-y-2">
                                    {supplierPayments.map((payment) => (
                                        <div
                                            key={payment.id}
                                            className="p-3 border border-orange-200 bg-orange-50 rounded-xl flex justify-between items-center"
                                        >
                                            <div>
                                                <div className="font-medium text-slate-900">
                                                    {payment.supplier?.name ||
                                                        "Unknown Supplier"}
                                                </div>
                                                <div className="text-xs text-slate-600">
                                                    {payment.payment_method}{" "}
                                                    {payment.reference_number &&
                                                        `- Ref: ${payment.reference_number}`}
                                                </div>
                                            </div>
                                            <div className="text-lg font-bold text-orange-600">
                                                -৳
                                                {parseFloat(
                                                    payment.amount,
                                                ).toLocaleString()}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div className="mt-3 p-3 bg-orange-100 rounded-xl flex justify-between items-center">
                                    <span className="font-semibold text-slate-900">
                                        Total Supplier Payments:
                                    </span>
                                    <span className="text-lg font-bold text-orange-700">
                                        -৳
                                        {totalSupplierPayments.toLocaleString()}
                                    </span>
                                </div>
                                <div className="mt-2 text-xs text-slate-600">
                                    * Supplier payments are automatically
                                    deducted from cash in hand
                                </div>
                            </div>
                        )}

                        {/* Cash in Hand */}
                        <div className="mb-8">
                            <h3 className="text-lg font-semibold text-slate-900 mb-4">
                                Cash in Hand
                            </h3>
                            <div className="p-4 border border-slate-200 rounded-xl">
                                <label className="block text-sm font-medium text-slate-700 mb-2">
                                    Total Cash in Hand at End of Day
                                </label>
                                <input
                                    type="number"
                                    value={cashInHand}
                                    onChange={(e) =>
                                        setCashInHand(Number(e.target.value))
                                    }
                                    className={`w-full rounded-xl border px-3 py-2 text-sm text-slate-900 focus:ring-2 ${
                                        !cashInHandValid
                                            ? "border-red-400 focus:ring-red-500 focus:border-red-500"
                                            : "border-slate-300 focus:ring-red-500 focus:border-red-500"
                                    }`}
                                    placeholder="Enter total cash in hand"
                                />
                                {!cashInHandValid && (
                                    <p className="text-red-600 text-sm mt-1">
                                        Expected: ৳
                                        {expectedCashInHand.toLocaleString()}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Notes */}
                        <div className="mb-6">
                            <h3 className="text-lg font-semibold text-slate-900 mb-4">
                                Notes (Optional)
                            </h3>
                            <textarea
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:ring-2 focus:ring-red-500 focus:border-red-500"
                                rows={3}
                                placeholder="Add any additional notes about this day..."
                            />
                        </div>

                        {/* Summary */}
                        <DailySummaryCard
                            totalSales={totalSales}
                            totalCredits={totalCredits}
                            totalDebits={totalDebits}
                            netAdjustment={netAdjustment}
                            totalSupplierPayments={totalSupplierPayments}
                            cashInHand={cashInHand}
                            netProfit={netProfit}
                        />

                        {/* Action Buttons */}
                        <div className="mt-6 space-y-4">
                            {/* Mark as Off Day Button */}
                            <div className="flex justify-center">
                                <button
                                    onClick={handleMarkOffDay}
                                    disabled={saving}
                                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-600 text-white rounded-xl font-medium hover:bg-slate-700 disabled:bg-slate-400 transition-colors"
                                >
                                    <CalendarOff className="h-5 w-5" />
                                    Mark as Off Day (No Sales)
                                </button>
                            </div>

                            {/* Save Button */}
                            <div className="flex justify-end">
                                <button
                                    onClick={handleSave}
                                    disabled={saving || !cashInHandValid}
                                    className="inline-flex items-center gap-2 px-6 py-3 bg-linear-to-r from-red-500 to-red-600 text-white rounded-xl font-medium hover:from-red-600 hover:to-red-700 disabled:from-red-300 disabled:to-red-400 transition-all shadow-sm text-lg"
                                >
                                    {saving ? (
                                        <Loader2 className="h-5 w-5 animate-spin" />
                                    ) : (
                                        <Save className="h-5 w-5" />
                                    )}
                                    Save Record
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};
