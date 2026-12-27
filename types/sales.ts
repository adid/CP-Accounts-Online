// Daily Sales Tracking Types
// Sales are determined by inventory updates at the end of each day

export interface Product {
  id: string;
  name: string;
  category: string;
  currentStock: number;
  unit: string;
  pricePerUnit: number;
}

export interface SupplierPayment {
  id: number;
  supplier: string;
  amount: number;
  payment_method: string;
  reference_number?: string;
  notes?: string;
}

export interface DailySalesRecord {
  id: string;
  date: string; // YYYY-MM-DD format
  products: DailySalesItem[];
  totalSales: number; // Total revenue from sales
  adjustments: SalesAdjustment[]; // Financial adjustments (includes expenses)
  totalAdjustments: number;
  supplierPayments?: number; // Total supplier payments made on this date
  supplierPaymentsList?: SupplierPayment[]; // List of supplier payments
  cashInHand: number; // Cash in hand at end of day
  netProfit: number; // totalSales + totalAdjustments
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DailySalesItem {
  productId: string;
  productName: string;
  category: string;
  openingStock: number; // Stock at the beginning of the day
  closingStock: number; // Stock at the end of the day (after user updates)
  quantitySold: number; // openingStock - closingStock
  pricePerUnit: number;
  revenue: number; // quantitySold * pricePerUnit
}

export interface SalesAdjustment {
  id: string;
  type: 'expense' | 'discount' | 'payment' | 'due' | 'due_bill' | 'other';
  transactionType: 'credit' | 'debit'; // credit = money in, debit = money out
  description: string;
  amount: number; // Always positive, sign determined by transactionType
}

export interface MonthlySummary {
  month: string; // YYYY-MM format
  totalSales: number;
  totalCredits: number; // Total credit adjustments
  totalDebits: number; // Total debit adjustments
  totalCashInHand: number;
  netProfit: number;
  daysRecorded: number;
  dailyRecords: DailySalesRecord[];
}

// API Request/Response Types
export interface CreateSalesRequest {
  date: string;
  sales_items: Array<{
    product_id: string;
    opening_stock: number;
    closing_stock: number;
    price_per_unit: number;
  }>;
  adjustments?: Array<{
    type: 'due_bill' | 'payment' | 'discount' | 'expense' | 'manual_adjustment' | 'other';
    transaction_type: 'credit' | 'debit';
    description: string;
    amount: number;
  }>;
  cash_in_hand: number;
  notes?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  current_stock: number;
  unit: string;
  price_per_unit: number;
}
