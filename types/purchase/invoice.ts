export interface PurchaseInvoice {
  id: string;
  invoiceNumber: string;
  date: string;
  items: InvoiceItem[];
  subtotal: number;
  itemDiscounts: number;
  afterItems: number;
  overallDiscountType: "none" | "percent" | "amount";
  overallDiscountValue: number;
  overallDiscount: number;
  totalPayable: number;
  notes?: string;
  supplierPhone?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceItem {
  id: string;
  productName: string;
  quantity: number;
  unit: string;
  unitCost: number;
  discountType: "none" | "percent" | "amount";
  discountValue: number;
  discountAmount: number;
  lineTotal: number;
}
