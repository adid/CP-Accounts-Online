/**
 * Product Types & Interfaces
 * Centralized type definitions for the Products module
 */

// Product Categories - matches backend validation
export const PRODUCT_CATEGORIES = ["Chicken", "Drinks"] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

// Product Units - matches backend validation
export const BUYING_UNITS = ["packet", "case", "pc"] as const;
export const SELLING_UNITS = ["stick", "pc", "bottle", "packet"] as const;
export type BuyingUnit = (typeof BUYING_UNITS)[number];
export type SellingUnit = (typeof SELLING_UNITS)[number];

/**
 * Product entity from the backend
 */
export interface Product {
  readonly id: number;
  name: string;
  category: ProductCategory | string;
  brand: string;
  buying_unit: BuyingUnit | string;
  buying_price: number;
  selling_unit: SellingUnit | string;
  selling_price: number;
  selling_unit_per_buying_unit: number;
  image_url?: string | null;
  description?: string | null;
  readonly created_at: string;
  readonly updated_at: string;
}

/**
 * Supplier entity for brand selection
 */
export interface Supplier {
  readonly id: number;
  name: string;
}

/**
 * Form data for creating/editing products
 * Uses string types for form inputs, converted to proper types on submission
 */
export interface ProductFormData {
  name: string;
  category: string;
  brand: string;
  buying_unit: string;
  buying_price: string;
  selling_unit: string;
  selling_price: string;
  selling_unit_per_buying_unit: string;
  image_url: string;
  description: string;
}

/**
 * Payload for API requests - properly typed for backend
 */
export interface ProductPayload {
  name: string;
  category: string;
  brand: string;
  buying_unit: string;
  buying_price: number;
  selling_unit: string;
  selling_price: number;
  selling_unit_per_buying_unit: number;
  image_url: string;
  description: string;
}

/**
 * API Response types
 */
export interface ApiResponse<T> {
  status: boolean;
  message: string;
  data: T;
}

export interface PaginatedData<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

/**
 * Initial form data factory
 */
export const createInitialFormData = (): ProductFormData => ({
  name: "",
  category: "",
  brand: "",
  buying_unit: "",
  buying_price: "",
  selling_unit: "",
  selling_price: "",
  selling_unit_per_buying_unit: "",
  image_url: "",
  description: "",
});

/**
 * Convert Product to FormData for editing
 */
export const productToFormData = (product: Product): ProductFormData => ({
  name: product.name,
  category: product.category,
  brand: product.brand,
  buying_unit: product.buying_unit,
  buying_price: String(product.buying_price),
  selling_unit: product.selling_unit,
  selling_price: String(product.selling_price),
  selling_unit_per_buying_unit: String(product.selling_unit_per_buying_unit || ""),
  image_url: product.image_url || "",
  description: product.description || "",
});

/**
 * Convert FormData to API Payload
 */
export const formDataToPayload = (formData: ProductFormData): ProductPayload => ({
  name: formData.name.trim(),
  category: formData.category,
  brand: formData.brand,
  buying_unit: formData.buying_unit,
  buying_price: parseFloat(formData.buying_price) || 0,
  selling_unit: formData.selling_unit,
  selling_price: parseFloat(formData.selling_price) || 0,
  selling_unit_per_buying_unit: parseInt(formData.selling_unit_per_buying_unit, 10) || 1,
  image_url: formData.image_url.trim(),
  description: formData.description.trim(),
});

/**
 * Form validation
 */
export const validateProductForm = (formData: ProductFormData): string[] => {
  const errors: string[] = [];
  
  if (!formData.name.trim()) errors.push("Product name is required");
  if (!formData.category) errors.push("Category is required");
  if (!formData.brand) errors.push("Brand is required");
  if (!formData.buying_unit) errors.push("Buying unit is required");
  if (!formData.buying_price || parseFloat(formData.buying_price) < 0) {
    errors.push("Valid buying price is required");
  }
  if (!formData.selling_unit) errors.push("Selling unit is required");
  if (!formData.selling_price || parseFloat(formData.selling_price) < 0) {
    errors.push("Valid selling price is required");
  }
  
  return errors;
};
