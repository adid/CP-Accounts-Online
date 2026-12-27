"use client";

import React, { memo, useMemo, useCallback } from "react";
import {
    X,
    Download,
    Calendar,
    Hash,
    User,
    Building2,
    Phone,
    MapPin,
} from "lucide-react";
import jsPDF from "jspdf";
import { saveAndShare } from "@/lib/native";

interface Purchase {
    id: number;
    created_at: string;
    extras?: number;
    subtotal: number;
    discount: number;
    total: number;
    due: number;
    payment_status: "paid" | "due";
    supplier?: {
        name: string;
        phone: string;
        address?: string;
    };
    user?: {
        username: string;
    };
    purchase_products?: Array<{
        id: number;
        quantity: number;
        unit_price: number;
        total: number;
        product?: {
            name: string;
            buying_unit: string;
        };
    }>;
}

interface PurchaseDetailsModalProps {
    purchase: Purchase | null;
    onClose: () => void;
}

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
    // Remove any non-ASCII characters and normalize the string
    return (
        String(text)
            .normalize("NFKD")
            .replace(/[^\x00-\x7F]/g, "")
            .trim() || "N/A"
    );
};

const PurchaseDetailsModal = memo(function PurchaseDetailsModal({
    purchase,
    onClose,
}: PurchaseDetailsModalProps) {
    if (!purchase) return null;

    const invoiceNumber = `PO-${purchase.id.toString().padStart(6, "0")}`;

    const formattedDateTime = useMemo(() => {
        return formatDateTime(purchase.created_at);
    }, [purchase.created_at]);

    const paidAmount = useMemo(() => {
        return Number(purchase.total) - Number(purchase.due || 0);
    }, [purchase.total, purchase.due]);

    const handleDownloadPDF = useCallback(() => {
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
        doc.text(String(invoiceNumber), 18 + boxWidth - 8, y + 14, {
            align: "right",
        });

        doc.setFont("helvetica", "normal");
        doc.text("Date:", 18, y + 21);
        doc.setFont("helvetica", "bold");
        doc.text(String(formattedDateTime), 18 + boxWidth - 8, y + 21, {
            align: "right",
        });

        doc.setFont("helvetica", "normal");
        doc.text("Created By:", 18, y + 28);
        doc.setFont("helvetica", "bold");
        doc.text(
            sanitizeText(purchase.user?.username),
            18 + boxWidth - 8,
            y + 28,
            {
                align: "right",
            }
        );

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
        doc.text(
            sanitizeText(purchase.supplier?.name),
            supplierBoxX + boxWidth - 8,
            y + 14,
            { align: "right" }
        );

        doc.setFont("helvetica", "normal");
        doc.text("Contact:", supplierBoxX + 4, y + 21);
        doc.setFont("helvetica", "bold");
        doc.text(
            sanitizeText(purchase.supplier?.phone),
            supplierBoxX + boxWidth - 8,
            y + 21,
            { align: "right" }
        );

        doc.setFont("helvetica", "normal");
        doc.text("Address:", supplierBoxX + 4, y + 28);
        doc.setFont("helvetica", "bold");
        const addressText = sanitizeText(purchase.supplier?.address);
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
        doc.text("UNIT", 100, y + 6, { align: "center" });
        doc.text("QTY", 125, y + 6, { align: "center" });
        doc.text("RATE", 150, y + 6, { align: "center" });
        doc.text("TOTAL", pageWidth - 18, y + 6, { align: "right" });
        y += 9;

        // Products Table Body
        doc.setTextColor(darkText[0], darkText[1], darkText[2]);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);

        purchase.purchase_products?.forEach((item, i) => {
            if (y > pageHeight - 60) {
                doc.addPage();
                y = 20;
            }

            if (i % 2 === 0) {
                doc.setFillColor(254, 242, 242);
                doc.rect(14, y, pageWidth - 28, 7, "F");
            }

            doc.setTextColor(darkText[0], darkText[1], darkText[2]);
            doc.text(String(i + 1), 18, y + 5);
            doc.text(
                sanitizeText(item.product?.name).substring(0, 35),
                28,
                y + 5
            );
            doc.text(sanitizeText(item.product?.buying_unit), 100, y + 5, {
                align: "center",
            });
            doc.text(String(item.quantity), 125, y + 5, { align: "center" });
            doc.text(Number(item.unit_price).toFixed(2), 150, y + 5, {
                align: "center",
            });
            doc.setFont("helvetica", "bold");
            doc.text(Number(item.total).toFixed(2), pageWidth - 18, y + 5, {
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
        doc.text(
            Number(purchase.subtotal).toFixed(2),
            summaryX + summaryWidth,
            y,
            { align: "right" }
        );
        y += 6;

        // Extra (always show)
        const extras = Number(purchase.extras || 0);
        doc.text("Extra (+):", summaryX, y);
        doc.setTextColor(goldAccent[0], goldAccent[1], goldAccent[2]);
        doc.text("+" + extras.toFixed(2), summaryX + summaryWidth, y, {
            align: "right",
        });
        doc.setTextColor(darkText[0], darkText[1], darkText[2]);
        y += 6;

        // Discount
        doc.text("Discount (-):", summaryX, y);
        doc.setTextColor(34, 197, 94); // Green
        doc.text(
            "-" + Number(purchase.discount).toFixed(2),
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
            "Tk " + Number(purchase.total).toFixed(2),
            summaryX + summaryWidth,
            y + 2,
            { align: "right" }
        );
        y += 14;

        // Paid Amount
        doc.setTextColor(darkText[0], darkText[1], darkText[2]);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.text("Paid:", summaryX, y);
        doc.setTextColor(34, 197, 94);
        doc.setFont("helvetica", "bold");
        doc.text(paidAmount.toFixed(2), summaryX + summaryWidth, y, {
            align: "right",
        });
        y += 6;

        // Payment Status
        doc.setTextColor(darkText[0], darkText[1], darkText[2]);
        doc.setFont("helvetica", "normal");
        doc.text("Payment Status:", summaryX, y);
        if (purchase.payment_status === "paid") {
            doc.setTextColor(34, 197, 94);
            doc.setFont("helvetica", "bold");
            doc.text("PAID", summaryX + summaryWidth, y, { align: "right" });
        } else {
            doc.setTextColor(245, 158, 11);
            doc.setFont("helvetica", "bold");
            doc.text("DUE", summaryX + summaryWidth, y, { align: "right" });
        }
        y += 8;

        // Due Amount with gold/red highlight
        if (Number(purchase.due) > 0) {
            doc.setFillColor(254, 249, 195);
            doc.roundedRect(
                summaryX - 4,
                y - 4,
                summaryWidth + 8,
                10,
                2,
                2,
                "F"
            );
            doc.setDrawColor(goldAccent[0], goldAccent[1], goldAccent[2]);
            doc.roundedRect(
                summaryX - 4,
                y - 4,
                summaryWidth + 8,
                10,
                2,
                2,
                "S"
            );
        }
        doc.setTextColor(primaryRed[0], primaryRed[1], primaryRed[2]);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text("DUE AMOUNT:", summaryX, y + 2);
        doc.text(
            "Tk " + Number(purchase.due || 0).toFixed(2),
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

        void saveAndShare(`${invoiceNumber}.pdf`, doc.output("blob"), "Purchase invoice");
    }, [purchase, invoiceNumber, formattedDateTime, paidAmount]);

    return (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                {/* Header with Red gradient */}
                <div className="bg-gradient-to-r from-red-600 to-red-500 px-6 py-4 flex items-center justify-between shrink-0">
                    <div className="text-white">
                        <h3 className="text-xl font-bold">
                            Purchase Order Details
                        </h3>
                        <p className="text-red-100 text-sm">{invoiceNumber}</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="h-9 w-9 flex items-center justify-center rounded-lg text-white/80 hover:text-white hover:bg-white/20 transition-colors"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="p-5 overflow-y-auto flex-1 space-y-4">
                    {/* Order Header Info */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Order Details Box */}
                        <div className="bg-red-50 rounded-xl border border-red-200 p-4">
                            <h3 className="text-xs font-semibold text-red-600 uppercase tracking-wider mb-3 flex items-center gap-2">
                                <Hash className="h-3.5 w-3.5" />
                                Order Details
                            </h3>
                            <div className="space-y-2.5">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-slate-600 flex items-center gap-2">
                                        <Hash className="h-3.5 w-3.5 text-slate-400" />
                                        Order Number:
                                    </span>
                                    <span className="text-sm font-semibold text-slate-800">
                                        {invoiceNumber}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-slate-600 flex items-center gap-2">
                                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                                        Date:
                                    </span>
                                    <span className="text-sm font-semibold text-slate-800">
                                        {formattedDateTime}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-slate-600 flex items-center gap-2">
                                        <User className="h-3.5 w-3.5 text-slate-400" />
                                        Created By:
                                    </span>
                                    <span className="text-sm font-semibold text-slate-800">
                                        {purchase.user?.username || "N/A"}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Supplier Info Box */}
                        <div className="bg-amber-50 rounded-xl border border-amber-200 p-4">
                            <h3 className="text-xs font-semibold text-amber-600 uppercase tracking-wider mb-3 flex items-center gap-2">
                                <Building2 className="h-3.5 w-3.5" />
                                Supplier Information
                            </h3>
                            <div className="space-y-2.5">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-slate-600 flex items-center gap-2">
                                        <Building2 className="h-3.5 w-3.5 text-slate-400" />
                                        Supplier:
                                    </span>
                                    <span className="text-sm font-semibold text-slate-800">
                                        {purchase.supplier?.name || "N/A"}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-slate-600 flex items-center gap-2">
                                        <Phone className="h-3.5 w-3.5 text-slate-400" />
                                        Contact:
                                    </span>
                                    <span className="text-sm font-semibold text-slate-800">
                                        {purchase.supplier?.phone || "N/A"}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-slate-600 flex items-center gap-2">
                                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                                        Address:
                                    </span>
                                    <span className="text-sm font-semibold text-slate-800 text-right max-w-[60%] truncate">
                                        {purchase.supplier?.address || "N/A"}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Products Table */}
                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gradient-to-r from-red-600 to-red-500 text-white">
                                    <tr>
                                        <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wider">
                                            #
                                        </th>
                                        <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wider">
                                            Product
                                        </th>
                                        <th className="px-4 py-2.5 text-center text-xs font-medium uppercase tracking-wider">
                                            Unit
                                        </th>
                                        <th className="px-4 py-2.5 text-center text-xs font-medium uppercase tracking-wider">
                                            Qty
                                        </th>
                                        <th className="px-4 py-2.5 text-right text-xs font-medium uppercase tracking-wider">
                                            Rate
                                        </th>
                                        <th className="px-4 py-2.5 text-right text-xs font-medium uppercase tracking-wider">
                                            Total
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {purchase.purchase_products?.map(
                                        (item, idx) => (
                                            <tr
                                                key={item.id}
                                                className={
                                                    idx % 2 === 0
                                                        ? "bg-red-50/30"
                                                        : "bg-white"
                                                }
                                            >
                                                <td className="px-4 py-2.5 text-sm text-slate-500">
                                                    {idx + 1}
                                                </td>
                                                <td className="px-4 py-2.5 text-sm font-medium text-slate-800">
                                                    {item.product?.name ||
                                                        "Unknown"}
                                                </td>
                                                <td className="px-4 py-2.5 text-center text-sm text-slate-600">
                                                    {item.product
                                                        ?.buying_unit || "unit"}
                                                </td>
                                                <td className="px-4 py-2.5 text-center text-sm text-slate-700">
                                                    {item.quantity}
                                                </td>
                                                <td className="px-4 py-2.5 text-right text-sm text-slate-700">
                                                    ৳
                                                    {Number(
                                                        item.unit_price
                                                    ).toFixed(2)}
                                                </td>
                                                <td className="px-4 py-2.5 text-right text-sm font-semibold text-slate-800">
                                                    ৳
                                                    {Number(item.total).toFixed(
                                                        2
                                                    )}
                                                </td>
                                            </tr>
                                        )
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Summary Section */}
                    <div className="bg-slate-50 rounded-xl border border-slate-200 p-4">
                        <div className="max-w-sm ml-auto space-y-2">
                            {/* Subtotal */}
                            <div className="flex justify-between text-sm">
                                <span className="text-slate-600">
                                    Subtotal:
                                </span>
                                <span className="font-medium text-slate-800">
                                    ৳{Number(purchase.subtotal).toFixed(2)}
                                </span>
                            </div>

                            {/* Extras */}
                            <div className="flex justify-between text-sm">
                                <span className="text-slate-600">
                                    Extras (+):
                                </span>
                                <span className="font-medium text-amber-600">
                                    +৳{Number(purchase.extras).toFixed(2)}
                                </span>
                            </div>

                            {/* Discount */}
                            <div className="flex justify-between text-sm">
                                <span className="text-slate-600">
                                    Discount (-):
                                </span>
                                <span className="font-medium text-emerald-600">
                                    -৳{Number(purchase.discount).toFixed(2)}
                                </span>
                            </div>

                            {/* Total Payable */}
                            <div className="border-t border-slate-200 pt-2 mt-2 flex justify-between items-center">
                                <span className="font-semibold text-slate-800">
                                    Total Payable:
                                </span>
                                <span className="text-lg font-bold text-red-600">
                                    ৳{Number(purchase.total).toFixed(2)}
                                </span>
                            </div>

                            {/* Paid */}
                            <div className="flex justify-between text-sm">
                                <span className="text-slate-600">Paid:</span>
                                <span className="font-semibold text-emerald-600">
                                    ৳{paidAmount.toFixed(2)}
                                </span>
                            </div>

                            {/* Payment Status */}
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-slate-600">
                                    Payment Status:
                                </span>
                                {purchase.payment_status === "paid" ? (
                                    <span className="px-2.5 py-0.5 text-xs font-semibold bg-emerald-100 text-emerald-700 rounded-full">
                                        Paid
                                    </span>
                                ) : (
                                    <span className="px-2.5 py-0.5 text-xs font-semibold bg-amber-100 text-amber-700 rounded-full">
                                        Due
                                    </span>
                                )}
                            </div>

                            {/* Due Amount */}
                            <div className="border-t border-slate-200 pt-2 mt-2 flex justify-between items-center">
                                <span className="font-semibold text-slate-800">
                                    Due Amount:
                                </span>
                                <span
                                    className={`text-lg font-bold ${
                                        Number(purchase.due) > 0
                                            ? "text-red-600"
                                            : "text-slate-400"
                                    }`}
                                >
                                    ৳{Number(purchase.due || 0).toFixed(2)}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer Actions */}
                <div className="border-t border-slate-100 px-5 py-4 flex justify-end gap-3 shrink-0 bg-slate-50">
                    <button
                        onClick={onClose}
                        className="px-5 py-2 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-colors font-medium"
                    >
                        Close
                    </button>
                    <button
                        onClick={handleDownloadPDF}
                        className="inline-flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-red-600 to-red-500 text-white rounded-xl hover:from-red-700 hover:to-red-600 transition-all shadow-md font-medium"
                    >
                        <Download className="h-4 w-4" />
                        Download PDF
                    </button>
                </div>
            </div>
        </div>
    );
});

export default PurchaseDetailsModal;
