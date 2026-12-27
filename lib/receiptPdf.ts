import type { DailySalesRecord } from "@/types/sales";

const money = (n: number) => `Tk ${n.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

/** Daily sales summary as a PDF (the browser version used window.print(), which Android WebView cannot do). */
export async function buildDailySalesPdf(record: DailySalesRecord): Promise<Blob> {
    const { jsPDF } = await import("jspdf");
    const autoTable = (await import("jspdf-autotable")).default;
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const width = doc.internal.pageSize.getWidth();

    const dateLabel = new Date(record.date).toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric" });
    doc.setFontSize(15);
    doc.text(`DAILY SALES SUMMARY - ${dateLabel}`, width / 2, 16, { align: "center" });

    doc.setFontSize(11);
    doc.text("Sales", 14, 26);
    autoTable(doc, {
        startY: 28,
        head: [["Product", "Opening", "Closing", "Sold", "Price/Unit", "Revenue"]],
        body: [
            ...record.products.map((p) => [
                p.productName,
                String(p.openingStock),
                String(p.closingStock),
                String(p.quantitySold),
                money(p.pricePerUnit),
                money(p.revenue),
            ]),
            [{ content: "TOTAL SALES", colSpan: 5, styles: { halign: "right", fontStyle: "bold" } }, { content: money(record.totalSales), styles: { fontStyle: "bold" } }],
        ],
        styles: { fontSize: 9 },
        headStyles: { fillColor: [71, 85, 105] },
        margin: { left: 14, right: 14 },
    });

    let y = (doc as any).lastAutoTable.finalY + 10;
    doc.setFontSize(11);
    doc.text("Adjustments & Expenses", 14, y);
    autoTable(doc, {
        startY: y + 2,
        head: [["Type", "Description", "Credit/Debit", "Amount"]],
        body: [
            ...record.adjustments.map((a) => [
                a.type.replace(/_/g, " ").toUpperCase(),
                a.description,
                a.transactionType === "credit" ? "Credit (+)" : "Debit (-)",
                money(a.amount),
            ]),
            [{ content: "NET ADJUSTMENT", colSpan: 3, styles: { halign: "right", fontStyle: "bold" } }, { content: money(record.totalAdjustments), styles: { fontStyle: "bold" } }],
        ],
        styles: { fontSize: 9 },
        headStyles: { fillColor: [71, 85, 105] },
        margin: { left: 14, right: 14 },
    });

    y = (doc as any).lastAutoTable.finalY + 12;
    doc.setFontSize(13);
    doc.text(`NET PROFIT/LOSS: ${money(record.netProfit)}`, width / 2, y, { align: "center" });
    doc.setFontSize(11);
    doc.text(`Cash in Hand: ${money(record.cashInHand)}`, width / 2, y + 8, { align: "center" });
    if (record.notes) {
        doc.setFontSize(9);
        doc.text(`Notes: ${record.notes}`, 14, y + 18, { maxWidth: width - 28 });
    }
    return doc.output("blob");
}
