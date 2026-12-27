export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  type?: string;
  brand?: string;
  description?: string;
  currentStock: number;
  minStockLevel: number;
  maxStockLevel: number;
  unit: string;
  lastUpdated: string;
  status: 'in-stock' | 'low-stock' | 'out-of-stock';
  sellingPrice?: number;
  profitMargin?: number;
}

export interface InboundTransaction {
  id: string;
  invoiceNumber: string;
  supplier: string;
  date: string;
  status: 'pending' | 'confirmed' | 'rejected';
  items: InboundItem[];
  uploadType: 'photo' | 'voice' | 'csv';
  confidence?: number;
}

export interface InboundItem {
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitCost: number;
  matched: boolean;
}

export interface OutboundTransaction {
  id: string;
  transactionId: string;
  customer: string;
  date: string;
  type: 'pos' | 'qr' | 'sms';
  items: OutboundItem[];
  status: 'completed' | 'pending' | 'returned';
}

export interface OutboundItem {
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface CostBreakdown {
  productId: string;
  productName: string;
  sku: string;
  importPrice: number;
  dutyRate: number;
  dutyAmount: number;
  transportCost: number;
  landedCost: number;
  marginRate: number;
  suggestedPrice: number;
  currentPrice: number;
  competitorAvgPrice?: number;
  currency: string;
}

export interface Alert {
  id: string;
  type: 'low-stock' | 'margin-alert' | 'duplicate' | 'mismatch' | 'info';
  severity: 'critical' | 'warning' | 'info';
  productId?: string;
  productName?: string;
  message: string;
  timestamp: string;
  read: boolean;
}
