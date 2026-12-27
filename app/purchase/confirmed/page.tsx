"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import jsPDF from "jspdf";
import { saveAndShare } from "@/lib/native";
import { Download, ArrowLeft, Plus, CheckCircle } from "lucide-react";
import LayoutWrapper from "@/components/LayoutWrapper";
import PurchaseDetailsView from "@/components/purchase/PurchaseDetailsView";
import { DiscountType, LineItem } from "@/components/purchase/types";

interface Totals {
    productCost?: number;
    extras?: number;
    subtotal: number;
    itemDiscounts?: number;
    afterItems?: number;
    overallType: DiscountType;
    overallValue: number;
    overallDiscount: number;
    grandTotal: number;
}

interface PurchaseRecord {
    supplier: string;
    supplierPhone?: string;
    supplierAddress?: string;
    username?: string;
    date: string;
    items: LineItem[];
    totals: Totals;
    purchaseId?: string;
    paidAmount?: number;
    paymentStatus?: "paid" | "due";
    dueAmount?: number;
}

// Utility functions
const clamp = (n: number, min = 0, max = Number.MAX_SAFE_INTEGER) =>
    Math.min(Math.max(n, min), max);
const lineSubtotal = (it: LineItem) => clamp(it.qty, 0) * clamp(it.unitCost, 0);
const lineDiscount = (it: LineItem) => {
    const sub = lineSubtotal(it);
    const discountType = it.discountType || "none";
    const discountValue = it.discountValue || 0;
    if (discountType === "percent")
        return (sub * clamp(discountValue, 0, 100)) / 100;
    if (discountType === "amount") return Math.min(clamp(discountValue), sub);
    return 0;
};
const lineTotal = (it: LineItem) =>
    Math.max(lineSubtotal(it) - lineDiscount(it), 0);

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

// Format date with time (e.g., 10 December 2025 3:45 pm)
const formatDateTime = (dateStr: string): string => {
    const date = new Date(dateStr);
    const day = date.getDate();
    const month = date.toLocaleString("en-US", { month: "long" });
    const year = date.getFullYear();
    const time = formatTime12h(date);
    return day + " " + month + " " + year + " " + time;
};

// Sanitize text for jsPDF to prevent encoding issues
const sanitizeText = (text: string | undefined | null): string => {
    if (!text) return "N/A";
    return (
        String(text)
            .normalize("NFKD")
            .replace(/[^\x00-\x7F]/g, "")
            .trim() || "N/A"
    );
};

export default function PurchaseConfirmedPage() {
    const [record, setRecord] = useState<PurchaseRecord | null>(null);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        try {
            const raw = localStorage.getItem("last_purchase");
            if (raw) setRecord(JSON.parse(raw) as PurchaseRecord);
        } catch (err) {
            console.error("Error loading purchase data:", err);
        }
    }, []);

    const downloadPDF = () => {
        if (!record || !mounted) return;
        const {
            supplier,
            supplierPhone,
            supplierAddress,
            date,
            items,
            totals,
            purchaseId,
        } = record;
        const calculatedSubtotal = items.reduce(
            (sum, item) => sum + lineTotal(item),
            0
        );

        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        let y = 15;

        // Colors - Red and Gold theme
        const primaryRed = [220, 38, 38]; // Red-600
        const goldAccent = [202, 138, 4]; // Yellow-600 (gold)
        const darkText = [30, 41, 59]; // Slate-800

        // Header with Red background
        doc.setFillColor(primaryRed[0], primaryRed[1], primaryRed[2]);
        doc.rect(0, 0, pageWidth, 35, "F");

        // Company Name
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(20);
        doc.setFont("helvetica", "bold");
        doc.text("CP Five Star", pageWidth / 2, 15, { align: "center" });
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.text("Bogura, Bangladesh", pageWidth / 2, 22, { align: "center" });
        doc.text("Contact: +880 1234-567890", pageWidth / 2, 28, {
            align: "center",
        });

        y = 45;

        // Title with gold accent line
        doc.setFillColor(goldAccent[0], goldAccent[1], goldAccent[2]);
        doc.rect(14, y - 2, pageWidth - 28, 0.8, "F");
        y += 8;

        doc.setTextColor(darkText[0], darkText[1], darkText[2]);
        doc.setFontSize(16);
        doc.setFont("helvetica", "bold");
        doc.text("PURCHASE ORDER", pageWidth / 2, y, { align: "center" });

        y += 12;

        // Order Details and Supplier Info boxes
        const boxWidth = (pageWidth - 38) / 2;
        const boxHeight = 38;

        // Order Details Box
        doc.setFillColor(255, 255, 255); // White background
        doc.roundedRect(14, y, boxWidth, boxHeight, 3, 3, "F");
        doc.setDrawColor(primaryRed[0], primaryRed[1], primaryRed[2]);
        doc.setLineWidth(0.3);
        doc.roundedRect(14, y, boxWidth, boxHeight, 3, 3, "S");

        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(primaryRed[0], primaryRed[1], primaryRed[2]);
        doc.text("ORDER DETAILS", 18, y + 6);

        doc.setFont("helvetica", "normal");
        doc.setTextColor(darkText[0], darkText[1], darkText[2]);
        doc.setFontSize(8);
        doc.text("Order Number:", 18, y + 14);
        doc.setFont("helvetica", "bold");
        doc.text(sanitizeText(purchaseId), 18 + boxWidth - 8, y + 14, {
            align: "right",
        });

        doc.setFont("helvetica", "normal");
        doc.text("Date:", 18, y + 21);
        doc.setFont("helvetica", "bold");
        const formattedDateStr = formatDateTime(date);
        doc.text(formattedDateStr, 18 + boxWidth - 8, y + 21, {
            align: "right",
        });

        doc.setFont("helvetica", "normal");
        doc.text("Created By:", 18, y + 28);
        doc.setFont("helvetica", "bold");
        doc.text(sanitizeText(record.username), 18 + boxWidth - 8, y + 28, {
            align: "right",
        });

        // Supplier Info Box
        const supplierBoxX = 14 + boxWidth + 10;
        doc.setFillColor(255, 255, 255); // White background
        doc.roundedRect(supplierBoxX, y, boxWidth, boxHeight, 3, 3, "F");
        doc.setDrawColor(goldAccent[0], goldAccent[1], goldAccent[2]);
        doc.roundedRect(supplierBoxX, y, boxWidth, boxHeight, 3, 3, "S");

        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(goldAccent[0], goldAccent[1], goldAccent[2]);
        doc.text("SUPPLIER INFORMATION", supplierBoxX + 4, y + 6);

        doc.setFont("helvetica", "normal");
        doc.setTextColor(darkText[0], darkText[1], darkText[2]);
        doc.setFontSize(8);
        doc.text("Supplier:", supplierBoxX + 4, y + 14);
        doc.setFont("helvetica", "bold");
        doc.text(sanitizeText(supplier), supplierBoxX + boxWidth - 8, y + 14, {
            align: "right",
        });

        doc.setFont("helvetica", "normal");
        doc.text("Contact:", supplierBoxX + 4, y + 21);
        doc.setFont("helvetica", "bold");
        doc.text(
            sanitizeText(supplierPhone),
            supplierBoxX + boxWidth - 8,
            y + 21,
            {
                align: "right",
            }
        );

        doc.setFont("helvetica", "normal");
        doc.text("Address:", supplierBoxX + 4, y + 28);
        doc.setFont("helvetica", "bold");
        const addressText = sanitizeText(supplierAddress);
        doc.text(
            addressText.substring(0, 25),
            supplierBoxX + boxWidth - 8,
            y + 28,
            { align: "right" }
        );

        y += boxHeight + 12;

        // Products Table Header with Red gradient effect
        doc.setFillColor(primaryRed[0], primaryRed[1], primaryRed[2]);
        doc.roundedRect(14, y, pageWidth - 28, 9, 2, 2, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.text("#", 18, y + 6);
        doc.text("PRODUCT", 28, y + 6);
        doc.text("UNIT", 95, y + 6, { align: "center" });
        doc.text("QTY", 115, y + 6, { align: "center" });
        doc.text("RATE", 135, y + 6, { align: "center" });
        doc.text("DISC", 157, y + 6, { align: "center" });
        doc.text("TOTAL", pageWidth - 18, y + 6, { align: "right" });
        y += 9;

        // Table Body
        doc.setTextColor(darkText[0], darkText[1], darkText[2]);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);

        items.forEach((it, i) => {
            if (y > pageHeight - 60) {
                doc.addPage();
                y = 20;
            }

            if (i % 2 === 0) {
                doc.setFillColor(254, 242, 242);
                doc.rect(14, y, pageWidth - 28, 7, "F");
            }

            const discType = it.discountType || "none";
            const discValue = it.discountValue || 0;
            const discountAmount =
                discType === "percent"
                    ? (lineSubtotal(it) * clamp(discValue, 0, 100)) / 100
                    : discType === "amount"
                    ? discValue
                    : 0;

            doc.setTextColor(darkText[0], darkText[1], darkText[2]);
            doc.text(String(i + 1), 18, y + 5);
            doc.text(sanitizeText(it.product).substring(0, 30), 28, y + 5);
            doc.text(sanitizeText(it.uom), 95, y + 5, { align: "center" });
            doc.text(String(it.qty), 115, y + 5, { align: "center" });
            doc.text(it.unitCost.toFixed(2), 135, y + 5, {
                align: "center",
            });
            doc.text(discountAmount.toFixed(2), 157, y + 5, {
                align: "center",
            });
            doc.setFont("helvetica", "bold");
            doc.text(lineTotal(it).toFixed(2), pageWidth - 18, y + 5, {
                align: "right",
            });
            doc.setFont("helvetica", "normal");
            y += 7;
        });

        y += 8;

        // Summary Section with elegant styling
        const summaryX = pageWidth - 90;
        const summaryWidth = 76;

        // Gold accent line
        doc.setFillColor(goldAccent[0], goldAccent[1], goldAccent[2]);
        doc.rect(14, y - 4, pageWidth - 28, 0.5, "F");
        y += 4;

        doc.setFontSize(9);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(darkText[0], darkText[1], darkText[2]);

        // Subtotal
        doc.text("Subtotal:", summaryX, y);
        doc.text(calculatedSubtotal.toFixed(2), summaryX + summaryWidth, y, {
            align: "right",
        });
        y += 6;

        // Extra (always show)
        const extrasVal = totals.extras || 0;
        doc.text("Extra (+):", summaryX, y);
        doc.setTextColor(goldAccent[0], goldAccent[1], goldAccent[2]);
        doc.text("+" + extrasVal.toFixed(2), summaryX + summaryWidth, y, {
            align: "right",
        });
        doc.setTextColor(darkText[0], darkText[1], darkText[2]);
        y += 6;

        // Discount
        doc.text("Discount (-):", summaryX, y);
        doc.setTextColor(34, 197, 94); // Green
        doc.text(
            "-" + totals.overallDiscount.toFixed(2),
            summaryX + summaryWidth,
            y,
            { align: "right" }
        );
        doc.setTextColor(darkText[0], darkText[1], darkText[2]);
        y += 8;

        // Total Payable with Red background
        doc.setFillColor(primaryRed[0], primaryRed[1], primaryRed[2]);
        doc.roundedRect(summaryX - 4, y - 4, summaryWidth + 8, 10, 2, 2, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text("TOTAL PAYABLE:", summaryX, y + 2);
        doc.text(
            "Tk " + totals.grandTotal.toFixed(2),
            summaryX + summaryWidth,
            y + 2,
            { align: "right" }
        );

        // Footer
        y = pageHeight - 15;
        doc.setFillColor(primaryRed[0], primaryRed[1], primaryRed[2]);
        doc.rect(0, pageHeight - 20, pageWidth, 20, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "italic");
        doc.setFontSize(9);
        doc.text("Thank you for your business!", pageWidth / 2, y, {
            align: "center",
        });
        y += 5;
        doc.setFontSize(7);
        doc.text(
            `Generated: ${formatDateTime(new Date().toISOString())}`,
            pageWidth / 2,
            y,
            { align: "center" }
        );

        void saveAndShare(`Purchase-Order-${purchaseId || date}.pdf`, doc.output("blob"), "Purchase order");
    };

    if (!mounted) {
        return (
            <LayoutWrapper>
                <div className="flex items-center justify-center min-h-96">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
                </div>
            </LayoutWrapper>
        );
    }

    if (!record) {
        return (
            <LayoutWrapper>
                <div className="max-w-2xl mx-auto text-center py-16">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-100 mb-4">
                        <CheckCircle className="h-8 w-8 text-slate-400" />
                    </div>
                    <h1 className="text-2xl font-bold text-slate-800 mb-2">
                        No Purchase Found
                    </h1>
                    <p className="text-slate-500 mb-6">
                        Start a new purchase to see the details here
                    </p>
                    <Link
                        href="/purchase/inbound"
                        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-red-500 to-red-600 text-white px-6 py-3 font-medium hover:from-red-600 hover:to-red-700 shadow-md transition-all"
                    >
                        <Plus className="h-4 w-4" />
                        Create Purchase Order
                    </Link>
                </div>
            </LayoutWrapper>
        );
    }

    const { supplier, date, items, totals, username } = record;
    const calculatedSubtotal = items.reduce(
        (sum, item) => sum + lineTotal(item),
        0
    );

    return (
        <LayoutWrapper>
            <div className="max-w-5xl mx-auto space-y-6">
                {/* Success Header */}
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center">
                        <CheckCircle className="h-5 w-5 text-emerald-600" />
                    </div>
                    <div className="flex-1">
                        <h1 className="text-lg font-semibold text-emerald-800">
                            Purchase Order Confirmed
                        </h1>
                        <p className="text-sm text-emerald-600">
                            Your purchase order has been created successfully
                        </p>
                    </div>
                    <button
                        onClick={downloadPDF}
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 text-white px-4 py-2 text-sm font-medium hover:bg-emerald-700 shadow-sm transition-all"
                    >
                        <Download className="h-4 w-4" />
                        Download PDF
                    </button>
                </div>

                {/* Purchase Details */}
                <PurchaseDetailsView
                    date={date}
                    purchaseId={record.purchaseId || "N/A"}
                    supplier={supplier}
                    supplierPhone={record.supplierPhone}
                    supplierAddress={record.supplierAddress}
                    username={username}
                    items={items}
                    productCost={totals.productCost}
                    extras={totals.extras}
                    subtotal={totals.subtotal || calculatedSubtotal}
                    overallDiscount={totals.overallDiscount}
                    totalPayable={totals.grandTotal}
                    paidAmount={record.paidAmount}
                    paymentStatus={record.paymentStatus}
                    dueAmount={record.dueAmount}
                />

                {/* Actions */}
                <div className="flex flex-col sm:flex-row justify-center gap-3">
                    <Link
                        href="/purchase"
                        onClick={() => {
                            localStorage.removeItem("last_purchase");
                            localStorage.removeItem("selected_supplier");
                        }}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-100 text-slate-700 px-6 py-2.5 font-medium hover:bg-slate-200 transition-all"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        View All Purchases
                    </Link>
                    <Link
                        href="/purchase/inbound"
                        onClick={() => {
                            localStorage.removeItem("last_purchase");
                            localStorage.removeItem("selected_supplier");
                        }}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-500 to-red-600 text-white px-6 py-2.5 font-medium hover:from-red-600 hover:to-red-700 shadow-md transition-all"
                    >
                        <Plus className="h-4 w-4" />
                        Create Another
                    </Link>
                </div>
            </div>
        </LayoutWrapper>
    );
}
