import type { ExportRow } from "./local/services/inventory";

const money = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const whole = (n: number) => Math.round(n).toLocaleString("en-US");

/** Same content as the PDF the Laravel server used to render with DomPDF. */
export async function buildInventoryPdf(rows: ExportRow[]): Promise<Blob> {
    const { jsPDF } = await import("jspdf");
    const autoTable = (await import("jspdf-autotable")).default;

    const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
    const pageWidth = doc.internal.pageSize.getWidth();

    doc.setFontSize(16);
    doc.text("CP Five Star - Inventory Report", pageWidth / 2, 15, { align: "center" });
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text(
        `Generated on ${new Date().toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}`,
        pageWidth / 2,
        21,
        { align: "center" }
    );
    doc.setTextColor(0);

    const groups = new Map<string, ExportRow[]>();
    for (const r of rows) groups.set(r.category, [...(groups.get(r.category) ?? []), r]);

    let y = 28;
    let totalValue = 0;
    for (const [category, items] of groups) {
        doc.setFontSize(11);
        if (y > 265) {
            doc.addPage();
            y = 15;
        }
        doc.text(`${category} (${items.length} items)`, 14, y);
        autoTable(doc, {
            startY: y + 2,
            head: [["Product", "Brand", "Stock", "Unit", "Price", "Value", "Status"]],
            body: items.map((i) => {
                const value = i.current_stock * i.selling_price;
                totalValue += value;
                return [i.product_name, i.brand, whole(i.current_stock), i.unit, money(i.selling_price), money(value), i.status];
            }),
            styles: { fontSize: 8 },
            headStyles: { fillColor: [51, 51, 51] },
            columnStyles: { 2: { halign: "center" }, 3: { halign: "center" }, 4: { halign: "right" }, 5: { halign: "right" }, 6: { halign: "center" } },
            margin: { left: 14, right: 14 },
        });
        y = (doc as any).lastAutoTable.finalY + 8;
    }

    if (y > 275) {
        doc.addPage();
        y = 15;
    }
    doc.setFontSize(12);
    doc.text(`Total Stock Value: Tk ${money(totalValue)}`, pageWidth - 14, y, { align: "right" });
    return doc.output("blob");
}

/** Same columns as App\Exports\InventoryExport. */
export async function buildInventoryXlsx(rows: ExportRow[]): Promise<Blob> {
    const ExcelJS = (await import("exceljs/dist/exceljs.min.js")).default;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Inventory");
    ws.columns = [
        { header: "Product Name", key: "name", width: 30 },
        { header: "Brand", key: "brand", width: 15 },
        { header: "Category", key: "category", width: 15 },
        { header: "Current Stock", key: "stock", width: 12 },
        { header: "Unit", key: "unit", width: 10 },
        { header: "Min Level", key: "min", width: 10 },
        { header: "Max Level", key: "max", width: 10 },
        { header: "Selling Price", key: "price", width: 12 },
        { header: "Stock Value", key: "value", width: 15 },
        { header: "Status", key: "status", width: 12 },
    ];
    for (const r of rows) {
        ws.addRow({
            name: r.product_name,
            brand: r.brand,
            category: r.category,
            stock: Math.round(r.current_stock),
            unit: r.unit,
            min: r.min_level ?? "N/A",
            max: r.max_level ?? "N/A",
            price: r.selling_price,
            value: r.current_stock * r.selling_price,
            status: r.status,
        });
    }
    ws.getRow(1).font = { bold: true };
    ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE5E7EB" } };
    ws.getColumn("price").numFmt = "#,##0.00";
    ws.getColumn("value").numFmt = "#,##0.00";
    const buffer = await wb.xlsx.writeBuffer();
    return new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
