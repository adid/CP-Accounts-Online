export type DiscountType = "none" | "percent" | "amount";

export type LineItem = {
    product: string;
    uom: string;
    qty: number;
    unitCost: number;
    discountType?: DiscountType;
    discountValue?: number;
};

export type Supplier = {
  id: string;
  name: string;
  location?: string;
  address?: string;
  category: string;
  phone?: string;
};

export type Product = {
  id: string;
  name: string;
  brand: string;
  type: string;
  category: string;
  unitCost: number;
  unit: string;
  buying_unit?: string;
  selling_unit?: string;
  selling_unit_per_buying_unit?: number;
  description?: string;
  image?: string;
};
