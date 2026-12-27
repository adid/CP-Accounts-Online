import { Product, InboundTransaction, OutboundTransaction, CostBreakdown, Alert } from '@/types/ics/inventory';

export const mockProducts: Product[] = [
  {
    id: '1',
    sku: 'GRN-001',
    name: 'Premium Basmati Rice 25kg',
    category: 'Grains & Cereals',
    type: 'Rice',
    brand: 'Golden Harvest',
    description: 'Long grain premium quality basmati rice, aged for superior aroma and taste. Perfect for biryani and pulao. Imported from India.',
    currentStock: 450,
    minStockLevel: 200,
    maxStockLevel: 1000,
    unit: 'bags',
    lastUpdated: '2025-11-02T10:30:00Z',
    status: 'in-stock',
    sellingPrice: 5060,
    profitMargin: 18.5
  },
  {
    id: '2',
    sku: 'OIL-001',
    name: 'Sunflower Cooking Oil 5L',
    category: 'Oils & Fats',
    type: 'Cooking Oil',
    brand: 'SunPure',
    description: 'Pure refined sunflower oil, rich in vitamin E. Heart-healthy cooking oil suitable for all types of cooking, frying, and baking.',
    currentStock: 85,
    minStockLevel: 100,
    maxStockLevel: 500,
    unit: 'bottles',
    lastUpdated: '2025-11-02T09:15:00Z',
    status: 'low-stock',
    sellingPrice: 1430,
    profitMargin: 15.2
  },
  {
    id: '3',
    sku: 'BEV-001',
    name: 'Premium Tea Bags 100pcs',
    category: 'Beverages',
    type: 'Tea',
    brand: 'Ceylon Gold',
    description: 'Premium Ceylon black tea in convenient tea bags. Rich flavor and aroma, perfect for morning and evening tea.',
    currentStock: 0,
    minStockLevel: 150,
    maxStockLevel: 600,
    unit: 'boxes',
    lastUpdated: '2025-11-01T14:20:00Z',
    status: 'out-of-stock',
    sellingPrice: 990,
    profitMargin: 22.5
  },
  {
    id: '4',
    sku: 'DAI-001',
    name: 'Full Cream Milk Powder 2.5kg',
    category: 'Dairy Products',
    type: 'Milk Powder',
    brand: 'DairyFresh',
    description: 'Instant full cream milk powder, rich in calcium and protein. Suitable for all ages. Made from 100% fresh cow milk.',
    currentStock: 220,
    minStockLevel: 100,
    maxStockLevel: 500,
    unit: 'bags',
    lastUpdated: '2025-11-02T08:45:00Z',
    status: 'in-stock',
    sellingPrice: 3575,
    profitMargin: 16.8
  },
  {
    id: '5',
    sku: 'SPI-001',
    name: 'Red Chili Powder 1kg',
    category: 'Spices & Condiments',
    type: 'Ground Spice',
    brand: 'SpiceMaster',
    description: 'Pure red chili powder with perfect heat and color. Adds flavor and spice to all dishes. No artificial colors or preservatives.',
    currentStock: 680,
    minStockLevel: 200,
    maxStockLevel: 800,
    unit: 'packs',
    lastUpdated: '2025-11-02T11:00:00Z',
    status: 'in-stock',
    sellingPrice: 743,
    profitMargin: 28.3
  },
  {
    id: '6',
    sku: 'PLS-001',
    name: 'Red Lentils (Masoor Dal) 10kg',
    category: 'Pulses & Legumes',
    type: 'Lentils',
    brand: 'Farm Fresh',
    description: 'Premium quality red lentils, cleaned and sorted. Rich in protein and fiber. Quick cooking and nutritious.',
    currentStock: 340,
    minStockLevel: 150,
    maxStockLevel: 600,
    unit: 'bags',
    lastUpdated: '2025-11-02T10:00:00Z',
    status: 'in-stock',
    sellingPrice: 3189,
    profitMargin: 19.5
  },
  {
    id: '7',
    sku: 'FLR-001',
    name: 'All Purpose Wheat Flour 50kg',
    category: 'Grains & Cereals',
    type: 'Flour',
    brand: 'MillersChoice',
    description: 'Premium quality wheat flour for all baking and cooking needs. Fine texture, perfect for bread, roti, and pastries.',
    currentStock: 180,
    minStockLevel: 100,
    maxStockLevel: 400,
    unit: 'bags',
    lastUpdated: '2025-11-02T09:30:00Z',
    status: 'in-stock',
    sellingPrice: 4235,
    profitMargin: 17.2
  },
  {
    id: '8',
    sku: 'SUG-001',
    name: 'White Refined Sugar 50kg',
    category: 'Sweeteners',
    type: 'Sugar',
    brand: 'SweetCrystal',
    description: 'Pure white refined sugar with fine crystals. Perfect sweetness for all beverages and cooking needs.',
    currentStock: 520,
    minStockLevel: 200,
    maxStockLevel: 1000,
    unit: 'bags',
    lastUpdated: '2025-11-02T10:15:00Z',
    status: 'in-stock',
    sellingPrice: 4620,
    profitMargin: 14.5
  },
  {
    id: '9',
    sku: 'SNK-001',
    name: 'Potato Chips Assorted 20x150g',
    category: 'Snacks & Confectionery',
    type: 'Chips',
    brand: 'CrunchyBites',
    description: 'Assorted flavors pack of crispy potato chips. Contains classic salted, BBQ, and sour cream flavors. Perfect for retail.',
    currentStock: 45,
    minStockLevel: 50,
    maxStockLevel: 300,
    unit: 'cartons',
    lastUpdated: '2025-11-02T11:30:00Z',
    status: 'low-stock',
    sellingPrice: 2749,
    profitMargin: 25.8
  },
  {
    id: '10',
    sku: 'BEV-002',
    name: 'Instant Coffee 500g Jar',
    category: 'Beverages',
    type: 'Coffee',
    brand: 'MorningBrew',
    description: 'Premium instant coffee with rich aroma and smooth taste. Made from 100% Arabica beans. Dissolves instantly in hot or cold water.',
    currentStock: 290,
    minStockLevel: 100,
    maxStockLevel: 400,
    unit: 'jars',
    lastUpdated: '2025-11-02T09:45:00Z',
    status: 'in-stock',
    sellingPrice: 2063,
    profitMargin: 21.5
  },
  {
    id: '11',
    sku: 'PAS-001',
    name: 'Penne Pasta 5kg',
    category: 'Pasta & Noodles',
    type: 'Pasta',
    brand: 'PastaVita',
    description: 'Durum wheat penne pasta, restaurant quality. Perfect al dente texture, holds sauce well. Bulk pack for commercial use.',
    currentStock: 165,
    minStockLevel: 80,
    maxStockLevel: 350,
    unit: 'bags',
    lastUpdated: '2025-11-02T10:20:00Z',
    status: 'in-stock',
    sellingPrice: 1705,
    profitMargin: 24.2
  },
  {
    id: '12',
    sku: 'SAU-001',
    name: 'Tomato Ketchup 5kg Bulk',
    category: 'Sauces & Condiments',
    type: 'Ketchup',
    brand: 'TomatoKing',
    description: 'Rich and tangy tomato ketchup made from ripe tomatoes. No artificial flavors. Perfect for restaurants and food service.',
    currentStock: 125,
    minStockLevel: 60,
    maxStockLevel: 250,
    unit: 'bottles',
    lastUpdated: '2025-11-02T08:30:00Z',
    status: 'in-stock',
    sellingPrice: 2475,
    profitMargin: 19.8
  },
  {
    id: '13',
    sku: 'VEG-001',
    name: 'Fresh Potato 50kg',
    category: 'Vegetables',
    type: 'Root Vegetable',
    brand: 'FarmDirect',
    description: 'Fresh farm potatoes, grade A quality. Perfect for all cooking needs. Locally sourced.',
    currentStock: 280,
    minStockLevel: 150,
    maxStockLevel: 600,
    unit: 'bags',
    lastUpdated: '2025-11-02T07:20:00Z',
    status: 'in-stock',
    sellingPrice: undefined,
    profitMargin: undefined
  }
];

export const mockInboundTransactions: InboundTransaction[] = [
  {
    id: 'INB-001',
    invoiceNumber: 'INV-2025-1234',
    supplier: 'Golden Harvest Foods Ltd',
    date: '2025-11-02T09:00:00Z',
    status: 'confirmed',
    uploadType: 'photo',
    confidence: 94,
    items: [
      {
        productId: '1',
        productName: 'Premium Basmati Rice 25kg',
        sku: 'GRN-001',
        quantity: 200,
        unitCost: 4125,
        matched: true
      },
      {
        productId: '7',
        productName: 'All Purpose Wheat Flour 50kg',
        sku: 'FLR-001',
        quantity: 80,
        unitCost: 3509,
        matched: true
      }
    ]
  },
  {
    id: 'INB-002',
    invoiceNumber: 'INV-2025-1235',
    supplier: 'Fresh Dairy Distributors',
    date: '2025-11-02T10:30:00Z',
    status: 'pending',
    uploadType: 'voice',
    confidence: 87,
    items: [
      {
        productId: '4',
        productName: 'Full Cream Milk Powder 2.5kg',
        sku: 'DAI-001',
        quantity: 120,
        unitCost: 2970,
        matched: false
      }
    ]
  },
  {
    id: 'INB-003',
    invoiceNumber: 'INV-2025-1236',
    supplier: 'SpiceMaster International',
    date: '2025-11-01T15:20:00Z',
    status: 'confirmed',
    uploadType: 'csv',
    confidence: 98,
    items: [
      {
        productId: '5',
        productName: 'Red Chili Powder 1kg',
        sku: 'SPI-001',
        quantity: 300,
        unitCost: 534,
        matched: true
      },
      {
        productId: '6',
        productName: 'Red Lentils (Masoor Dal) 10kg',
        sku: 'PLS-001',
        quantity: 150,
        unitCost: 2563,
        matched: true
      }
    ]
  },
  {
    id: 'INB-004',
    invoiceNumber: 'INV-2025-1237',
    supplier: 'SunPure Oil Mills',
    date: '2025-11-01T11:00:00Z',
    status: 'confirmed',
    uploadType: 'photo',
    confidence: 96,
    items: [
      {
        productId: '2',
        productName: 'Sunflower Cooking Oil 5L',
        sku: 'OIL-001',
        quantity: 250,
        unitCost: 1210,
        matched: true
      }
    ]
  },
  {
    id: 'INB-005',
    invoiceNumber: 'INV-2025-1238',
    supplier: 'Ceylon Tea Imports',
    date: '2025-10-28T14:30:00Z',
    status: 'rejected',
    uploadType: 'csv',
    confidence: 92,
    items: [
      {
        productId: '3',
        productName: 'Premium Tea Bags 100pcs',
        sku: 'BEV-001',
        quantity: 200,
        unitCost: 765,
        matched: true
      }
    ]
  }
];

export const mockOutboundTransactions: OutboundTransaction[] = [
  {
    id: 'OUT-001',
    transactionId: 'TXN-20251102-001',
    customer: 'Green Valley Supermarket',
    date: '2025-11-02T11:15:00Z',
    type: 'pos',
    status: 'completed',
    items: [
      {
        productId: '1',
        productName: 'Premium Basmati Rice 25kg',
        sku: 'GRN-001',
        quantity: 50,
        unitPrice: 5060,
        total: 253000
      },
      {
        productId: '2',
        productName: 'Sunflower Cooking Oil 5L',
        sku: 'OIL-001',
        quantity: 30,
        unitPrice: 1430,
        total: 42900
      },
      {
        productId: '8',
        productName: 'White Refined Sugar 50kg',
        sku: 'SUG-001',
        quantity: 20,
        unitPrice: 4620,
        total: 92400
      }
    ]
  },
  {
    id: 'OUT-002',
    transactionId: 'TXN-20251102-002',
    customer: 'City Mart Retail Chain',
    date: '2025-11-02T10:45:00Z',
    type: 'qr',
    status: 'completed',
    items: [
      {
        productId: '4',
        productName: 'Full Cream Milk Powder 2.5kg',
        sku: 'DAI-001',
        quantity: 60,
        unitPrice: 3575,
        total: 214500
      },
      {
        productId: '10',
        productName: 'Instant Coffee 500g Jar',
        sku: 'BEV-002',
        quantity: 40,
        unitPrice: 2063,
        total: 82520
      }
    ]
  },
  {
    id: 'OUT-003',
    transactionId: 'TXN-20251102-003',
    customer: 'FreshMart Downtown',
    date: '2025-11-02T09:30:00Z',
    type: 'sms',
    status: 'pending',
    items: [
      {
        productId: '6',
        productName: 'Red Lentils (Masoor Dal) 10kg',
        sku: 'PLS-001',
        quantity: 35,
        unitPrice: 3189,
        total: 111615
      },
      {
        productId: '5',
        productName: 'Red Chili Powder 1kg',
        sku: 'SPI-001',
        quantity: 80,
        unitPrice: 743,
        total: 59440
      }
    ]
  },
  {
    id: 'OUT-004',
    transactionId: 'TXN-20251101-004',
    customer: 'QuickStop Convenience Stores',
    date: '2025-11-01T16:20:00Z',
    type: 'pos',
    status: 'completed',
    items: [
      {
        productId: '9',
        productName: 'Potato Chips Assorted 20x150g',
        sku: 'SNK-001',
        quantity: 25,
        unitPrice: 2749,
        total: 68725
      },
      {
        productId: '12',
        productName: 'Tomato Ketchup 5kg Bulk',
        sku: 'SAU-001',
        quantity: 15,
        unitPrice: 2475,
        total: 37125
      }
    ]
  },
  {
    id: 'OUT-005',
    transactionId: 'TXN-20251101-005',
    customer: 'Sunrise Mini Market',
    date: '2025-11-01T14:10:00Z',
    type: 'qr',
    status: 'completed',
    items: [
      {
        productId: '7',
        productName: 'All Purpose Wheat Flour 50kg',
        sku: 'FLR-001',
        quantity: 18,
        unitPrice: 4235,
        total: 76230
      },
      {
        productId: '11',
        productName: 'Penne Pasta 5kg',
        sku: 'PAS-001',
        quantity: 22,
        unitPrice: 1705,
        total: 37510
      }
    ]
  }
];

export const mockCostBreakdowns: CostBreakdown[] = [
  {
    productId: '1',
    productName: 'Premium Basmati Rice 25kg',
    sku: 'GRN-001',
    importPrice: 4125,
    dutyRate: 8,
    dutyAmount: 330,
    transportCost: 253,
    landedCost: 4708,
    marginRate: 18.5,
    suggestedPrice: 5579,
    currentPrice: 5060,
    competitorAvgPrice: 5335,
    currency: 'BDT'
  },
  {
    productId: '2',
    productName: 'Sunflower Cooking Oil 5L',
    sku: 'OIL-001',
    importPrice: 1210,
    dutyRate: 5,
    dutyAmount: 61,
    transportCost: 83,
    landedCost: 1354,
    marginRate: 15.2,
    suggestedPrice: 1559,
    currentPrice: 1430,
    competitorAvgPrice: 1485,
    currency: 'BDT'
  },
  {
    productId: '3',
    productName: 'Premium Tea Bags 100pcs',
    sku: 'BEV-001',
    importPrice: 765,
    dutyRate: 10,
    dutyAmount: 77,
    transportCost: 50,
    landedCost: 892,
    marginRate: 22.5,
    suggestedPrice: 1091,
    currentPrice: 990,
    competitorAvgPrice: 1018,
    currency: 'BDT'
  },
  {
    productId: '4',
    productName: 'Full Cream Milk Powder 2.5kg',
    sku: 'DAI-001',
    importPrice: 2970,
    dutyRate: 12,
    dutyAmount: 356,
    transportCost: 165,
    landedCost: 3491,
    marginRate: 16.8,
    suggestedPrice: 4078,
    currentPrice: 3575,
    competitorAvgPrice: 3740,
    currency: 'BDT'
  },
  {
    productId: '5',
    productName: 'Red Chili Powder 1kg',
    sku: 'SPI-001',
    importPrice: 534,
    dutyRate: 8,
    dutyAmount: 43,
    transportCost: 39,
    landedCost: 616,
    marginRate: 28.3,
    suggestedPrice: 789,
    currentPrice: 743,
    competitorAvgPrice: 770,
    currency: 'BDT'
  },
  {
    productId: '6',
    productName: 'Red Lentils (Masoor Dal) 10kg',
    sku: 'PLS-001',
    importPrice: 2563,
    dutyRate: 5,
    dutyAmount: 128,
    transportCost: 132,
    landedCost: 2823,
    marginRate: 19.5,
    suggestedPrice: 3375,
    currentPrice: 3189,
    competitorAvgPrice: 3300,
    currency: 'BDT'
  },
  {
    productId: '7',
    productName: 'All Purpose Wheat Flour 50kg',
    sku: 'FLR-001',
    importPrice: 3509,
    dutyRate: 6,
    dutyAmount: 210,
    transportCost: 215,
    landedCost: 3934,
    marginRate: 17.2,
    suggestedPrice: 4610,
    currentPrice: 4235,
    competitorAvgPrice: 4400,
    currency: 'BDT'
  },
  {
    productId: '8',
    productName: 'White Refined Sugar 50kg',
    sku: 'SUG-001',
    importPrice: 3905,
    dutyRate: 8,
    dutyAmount: 312,
    transportCost: 237,
    landedCost: 4454,
    marginRate: 14.5,
    suggestedPrice: 5100,
    currentPrice: 4620,
    competitorAvgPrice: 4840,
    currency: 'BDT'
  },
  {
    productId: '9',
    productName: 'Potato Chips Assorted 20x150g',
    sku: 'SNK-001',
    importPrice: 2035,
    dutyRate: 15,
    dutyAmount: 305,
    transportCost: 105,
    landedCost: 2445,
    marginRate: 25.8,
    suggestedPrice: 3077,
    currentPrice: 2749,
    competitorAvgPrice: 2915,
    currency: 'BDT'
  },
  {
    productId: '10',
    productName: 'Instant Coffee 500g Jar',
    sku: 'BEV-002',
    importPrice: 1568,
    dutyRate: 10,
    dutyAmount: 157,
    transportCost: 94,
    landedCost: 1819,
    marginRate: 21.5,
    suggestedPrice: 2209,
    currentPrice: 2063,
    competitorAvgPrice: 2145,
    currency: 'BDT'
  },
  {
    productId: '11',
    productName: 'Penne Pasta 5kg',
    sku: 'PAS-001',
    importPrice: 1298,
    dutyRate: 8,
    dutyAmount: 104,
    transportCost: 83,
    landedCost: 1485,
    marginRate: 24.2,
    suggestedPrice: 1843,
    currentPrice: 1705,
    competitorAvgPrice: 1760,
    currency: 'BDT'
  },
  {
    productId: '12',
    productName: 'Tomato Ketchup 5kg Bulk',
    sku: 'SAU-001',
    importPrice: 1925,
    dutyRate: 10,
    dutyAmount: 193,
    transportCost: 132,
    landedCost: 2250,
    marginRate: 19.8,
    suggestedPrice: 2695,
    currentPrice: 2475,
    competitorAvgPrice: 2585,
    currency: 'BDT'
  }
];

export const mockAlerts: Alert[] = [
  {
    id: 'ALT-001',
    type: 'margin-alert',
    severity: 'critical',
    productId: '13',
    productName: 'Fresh Potato 50kg',
    message: 'URGENT: Selling price not set for Fresh Potato 50kg (SKU: VEG-001). Please set selling price immediately to enable sales.',
    timestamp: '2025-11-02T12:00:00Z',
    read: false
  },
  {
    id: 'ALT-002',
    type: 'low-stock',
    severity: 'critical',
    productId: '3',
    productName: 'Premium Tea Bags 100pcs',
    message: 'Stock level critical: 0 boxes (minimum: 150 boxes). Urgent reorder required!',
    timestamp: '2025-11-02T11:30:00Z',
    read: false
  },
  {
    id: 'ALT-003',
    type: 'low-stock',
    severity: 'warning',
    productId: '2',
    productName: 'Sunflower Cooking Oil 5L',
    message: 'Stock below minimum threshold: 85 bottles (minimum: 100 bottles)',
    timestamp: '2025-11-02T10:15:00Z',
    read: false
  },
  {
    id: 'ALT-004',
    type: 'low-stock',
    severity: 'warning',
    productId: '9',
    productName: 'Potato Chips Assorted 20x150g',
    message: 'Stock below minimum threshold: 45 cartons (minimum: 50 cartons)',
    timestamp: '2025-11-02T09:45:00Z',
    read: false
  },
  {
    id: 'ALT-005',
    type: 'mismatch',
    severity: 'warning',
    message: 'Invoice INV-2025-1235 from Fresh Dairy Distributors contains unmatched products requiring confirmation',
    timestamp: '2025-11-02T10:30:00Z',
    read: false
  },
  {
    id: 'ALT-006',
    type: 'margin-alert',
    severity: 'warning',
    productId: '2',
    productName: 'Sunflower Cooking Oil 5L',
    message: 'Selling price below suggested margin: Current ৳1,430 vs suggested ৳1,559. Consider price adjustment.',
    timestamp: '2025-11-02T09:00:00Z',
    read: true
  },
  {
    id: 'ALT-007',
    type: 'margin-alert',
    severity: 'warning',
    productId: '4',
    productName: 'Full Cream Milk Powder 2.5kg',
    message: 'Price significantly below suggested: ৳3,575 vs suggested ৳4,078. Margin loss of ৳503 per unit.',
    timestamp: '2025-11-02T08:30:00Z',
    read: true
  },
  {
    id: 'ALT-008',
    type: 'info',
    severity: 'info',
    message: 'Successfully processed 4 inbound shipments today totaling 1,180 units',
    timestamp: '2025-11-02T08:00:00Z',
    read: true
  },
  {
    id: 'ALT-009',
    type: 'info',
    severity: 'info',
    message: 'Monthly sales report: Total revenue ৳49,80,800 with average margin of 19.8%',
    timestamp: '2025-11-01T18:00:00Z',
    read: true
  }
];
