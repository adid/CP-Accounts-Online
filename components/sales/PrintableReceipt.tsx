import React from "react";
import { DailySalesRecord } from "@/types/sales";
import { isNative, saveAndShare } from "@/lib/native";

interface PrintableReceiptProps {
  record: DailySalesRecord;
}

export const PrintableReceipt: React.FC<PrintableReceiptProps> = ({
  record,
}) => {
  return (
    <div className="print-only bg-white p-8 font-sans">
      <style jsx>{`
        @media print {
          .print-only {
            display: block;
          }
          body {
            margin: 0;
            padding: 20px;
          }
        }
        @media screen {
          .print-only {
            display: none;
          }
        }
      `}</style>

      <h1 className="text-center text-2xl font-bold mb-6">
        DAILY SALES SUMMARY - {new Date(record.date).toLocaleDateString()}
      </h1>

      {/* Sales Section */}
      <section className="mb-6">
        <h3 className="text-lg font-semibold mb-2">Sales</h3>
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-gray-300 px-4 py-2 text-left">
                Product
              </th>
              <th className="border border-gray-300 px-4 py-2 text-left">
                Opening
              </th>
              <th className="border border-gray-300 px-4 py-2 text-left">
                Closing
              </th>
              <th className="border border-gray-300 px-4 py-2 text-left">
                Sold
              </th>
              <th className="border border-gray-300 px-4 py-2 text-left">
                Price
              </th>
              <th className="border border-gray-300 px-4 py-2 text-left">
                Revenue
              </th>
            </tr>
          </thead>
          <tbody>
            {record.products.map((product, index) => (
              <tr key={index}>
                <td className="border border-gray-300 px-4 py-2">
                  {product.productName}
                </td>
                <td className="border border-gray-300 px-4 py-2">
                  {product.openingStock}
                </td>
                <td className="border border-gray-300 px-4 py-2">
                  {product.closingStock}
                </td>
                <td className="border border-gray-300 px-4 py-2">
                  {product.quantitySold}
                </td>
                <td className="border border-gray-300 px-4 py-2">
                  ৳{product.pricePerUnit}
                </td>
                <td className="border border-gray-300 px-4 py-2">
                  ৳{product.revenue.toLocaleString()}
                </td>
              </tr>
            ))}
            <tr className="bg-gray-100 font-bold">
              <td
                colSpan={5}
                className="border border-gray-300 px-4 py-2 text-right"
              >
                TOTAL SALES
              </td>
              <td className="border border-gray-300 px-4 py-2">
                ৳{record.totalSales.toLocaleString()}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Adjustments Section */}
      <section className="mb-6">
        <h3 className="text-lg font-semibold mb-2">Adjustments & Expenses</h3>
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-gray-300 px-4 py-2 text-left">
                Type
              </th>
              <th className="border border-gray-300 px-4 py-2 text-left">
                Description
              </th>
              <th className="border border-gray-300 px-4 py-2 text-left">
                Credit/Debit
              </th>
              <th className="border border-gray-300 px-4 py-2 text-left">
                Amount
              </th>
            </tr>
          </thead>
          <tbody>
            {record.adjustments.map((adj, index) => (
              <tr key={index}>
                <td className="border border-gray-300 px-4 py-2">
                  {adj.type.replace(/_/g, " ").toUpperCase()}
                </td>
                <td className="border border-gray-300 px-4 py-2">
                  {adj.description}
                </td>
                <td className="border border-gray-300 px-4 py-2">
                  {adj.transactionType === "credit"
                    ? "Credit (+)"
                    : "Debit (-)"}
                </td>
                <td className="border border-gray-300 px-4 py-2">
                  ৳{adj.amount.toLocaleString()}
                </td>
              </tr>
            ))}
            <tr className="bg-gray-100 font-bold">
              <td
                colSpan={3}
                className="border border-gray-300 px-4 py-2 text-right"
              >
                NET ADJUSTMENT
              </td>
              <td className="border border-gray-300 px-4 py-2">
                ৳{record.totalAdjustments.toLocaleString()}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Summary Section */}
      <section className="mt-8 p-6 bg-green-50 rounded-lg border-2 border-green-200">
        <h2 className="text-center text-xl font-bold mb-4">
          NET PROFIT/LOSS: ৳{record.netProfit.toLocaleString()}
        </h2>
        <p className="text-center">
          <strong>Cash in Hand:</strong> ৳{record.cashInHand.toLocaleString()}
        </p>
      </section>
    </div>
  );
};

export const generatePrintWindow = async (record: DailySalesRecord) => {
  // The Android WebView has no print dialog / pop-ups: make a PDF and open the share sheet
  // (from there: Print, Save to Drive/Files, WhatsApp …).
  if (isNative()) {
    const { buildDailySalesPdf } = await import("@/lib/receiptPdf");
    const blob = await buildDailySalesPdf(record);
    await saveAndShare(`Daily-Sales-${record.date}.pdf`, blob, "Daily sales summary");
    return;
  }
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert("Please allow pop-ups to print the receipt");
    return;
  }

  const content = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Daily Sales Summary - ${record.date}</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        body {
          font-family: Arial, sans-serif;
          padding: 20px;
          color: #333;
        }
        h1 {
          text-align: center;
          margin-bottom: 30px;
          color: #1e293b;
        }
        h3 {
          margin-top: 20px;
          margin-bottom: 10px;
          color: #475569;
          font-size: 18px;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
        }
        th, td {
          padding: 10px;
          text-align: left;
          border: 1px solid #ddd;
        }
        th {
          background-color: #f1f5f9;
          font-weight: 600;
        }
        .total-row {
          font-weight: bold;
          background-color: #f8fafc;
        }
        .summary-box {
          margin-top: 30px;
          padding: 20px;
          background-color: #ecfdf5;
          border-radius: 8px;
          border: 2px solid #10b981;
        }
        .summary-box h2 {
          text-align: center;
          color: #059669;
          margin-bottom: 15px;
        }
        .summary-box p {
          text-align: center;
          font-size: 16px;
        }
        @media print {
          body {
            padding: 10px;
          }
          .no-print {
            display: none;
          }
        }
      </style>
    </head>
    <body>
      <h1>DAILY SALES SUMMARY - ${new Date(record.date).toLocaleDateString(
        "en-GB",
        {
          year: "numeric",
          month: "long",
          day: "numeric",
        }
      )}</h1>
      
      <h3>Sales</h3>
      <table>
        <thead>
          <tr>
            <th>Product</th>
            <th>Opening</th>
            <th>Closing</th>
            <th>Sold</th>
            <th>Price/Unit</th>
            <th>Revenue</th>
          </tr>
        </thead>
        <tbody>
          ${record.products
            .map(
              (p) => `
            <tr>
              <td>${p.productName}</td>
              <td>${p.openingStock}</td>
              <td>${p.closingStock}</td>
              <td>${p.quantitySold}</td>
              <td>৳${p.pricePerUnit.toLocaleString()}</td>
              <td>৳${p.revenue.toLocaleString()}</td>
            </tr>
          `
            )
            .join("")}
          <tr class="total-row">
            <td colspan="5" style="text-align: right;">TOTAL SALES</td>
            <td>৳${record.totalSales.toLocaleString()}</td>
          </tr>
        </tbody>
      </table>
      
      <h3>Adjustments & Expenses</h3>
      <table>
        <thead>
          <tr>
            <th>Type</th>
            <th>Description</th>
            <th>Credit/Debit</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          ${record.adjustments
            .map(
              (adj: any) => `
            <tr>
              <td>${adj.type.replace(/_/g, " ").toUpperCase()}</td>
              <td>${adj.description}</td>
              <td>${
                adj.transactionType === "credit" ? "Credit (+)" : "Debit (-)"
              }</td>
              <td>৳${adj.amount.toLocaleString()}</td>
            </tr>
          `
            )
            .join("")}
          <tr class="total-row">
            <td colspan="3" style="text-align: right;">NET ADJUSTMENT</td>
            <td>৳${record.totalAdjustments.toLocaleString()}</td>
          </tr>
        </tbody>
      </table>
      
      <div class="summary-box">
        <h2>NET PROFIT/LOSS: ৳${record.netProfit.toLocaleString()}</h2>
        <p><strong>Cash in Hand:</strong> ৳${record.cashInHand.toLocaleString()}</p>
        ${
          record.notes
            ? `<p style="margin-top: 10px;"><strong>Notes:</strong> ${record.notes}</p>`
            : ""
        }
      </div>
      
      <script>
        window.onload = function() {
          window.print();
        };
      </script>
    </body>
    </html>
  `;

  printWindow.document.write(content);
  printWindow.document.close();
};
