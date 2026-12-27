import ProductPhotoPicker from "@/components/products/ProductPhotoPicker";
import React, { memo, useCallback, useEffect, useRef } from "react";
import { X, Save, Loader2 } from "lucide-react";
import {
    Product,
    ProductFormData,
    Supplier,
    PRODUCT_CATEGORIES,
    BUYING_UNITS,
    SELLING_UNITS,
} from "./types";

interface ProductModalProps {
    show: boolean;
    editingProduct: Product | null;
    formData: ProductFormData;
    suppliers: Supplier[];
    saving: boolean;
    onClose: () => void;
    onSave: () => void;
    onInputChange: (field: string, value: string) => void;
}

// Common input styles
const inputStyles = `
  w-full rounded-lg border border-slate-200 px-3 py-2.5
  bg-white text-slate-900 placeholder:text-slate-400
  focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500
  transition-colors
`.trim();

const selectStyles = `${inputStyles} appearance-none cursor-pointer pr-10`;

const numberInputStyles = `${inputStyles} [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none`;

const ProductModal: React.FC<ProductModalProps> = memo(
    ({
        show,
        editingProduct,
        formData,
        suppliers,
        saving,
        onClose,
        onSave,
        onInputChange,
    }) => {
        const firstInputRef = useRef<HTMLInputElement>(null);

        // Focus first input when modal opens
        useEffect(() => {
            if (show && firstInputRef.current) {
                setTimeout(() => firstInputRef.current?.focus(), 100);
            }
        }, [show]);

        // Handle escape key to close modal
        useEffect(() => {
            const handleEscape = (e: KeyboardEvent) => {
                if (e.key === "Escape" && !saving) onClose();
            };
            if (show) {
                document.addEventListener("keydown", handleEscape);
                document.body.style.overflow = "hidden";
            }
            return () => {
                document.removeEventListener("keydown", handleEscape);
                document.body.style.overflow = "";
            };
        }, [show, saving, onClose]);

        // Handle backdrop click
        const handleBackdropClick = useCallback(
            (e: React.MouseEvent) => {
                if (e.target === e.currentTarget && !saving) onClose();
            },
            [saving, onClose]
        );

        // Show conversion info when units differ
        const showUnitConversion =
            formData.buying_unit &&
            formData.selling_unit &&
            formData.buying_unit !== formData.selling_unit;

        if (!show) return null;

        return (
            <div
                className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in"
                onClick={handleBackdropClick}
                role="dialog"
                aria-modal="true"
                aria-labelledby="modal-title"
            >
                <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
                    {/* Modal Header */}
                    <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-white">
                        <div>
                            <h2
                                id="modal-title"
                                className="text-xl font-bold text-slate-900"
                            >
                                {editingProduct
                                    ? "Edit Product"
                                    : "Add New Product"}
                            </h2>
                            <p className="text-sm text-slate-500 mt-0.5">
                                {editingProduct
                                    ? "Update product information"
                                    : "Fill in the product details below"}
                            </p>
                        </div>
                        <button
                            onClick={onClose}
                            disabled={saving}
                            className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-red-500"
                            aria-label="Close modal"
                        >
                            <X className="h-5 w-5" aria-hidden="true" />
                        </button>
                    </div>

                    {/* Modal Body */}
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            onSave();
                        }}
                        className="flex-1 overflow-y-auto"
                    >
                        <div className="p-6 space-y-6">
                            {/* Product Name */}
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                    Product Name{" "}
                                    <span className="text-red-500">*</span>
                                </label>
                                <input
                                    ref={firstInputRef}
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) =>
                                        onInputChange("name", e.target.value)
                                    }
                                    required
                                    maxLength={255}
                                    className={inputStyles}
                                    placeholder="Enter product name"
                                />
                            </div>

                            {/* Category & Brand Row */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                        Category{" "}
                                        <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={formData.category}
                                        onChange={(e) =>
                                            onInputChange(
                                                "category",
                                                e.target.value
                                            )
                                        }
                                        required
                                        className={selectStyles}
                                    >
                                        <option value="">
                                            Select Category
                                        </option>
                                        {PRODUCT_CATEGORIES.map((category) => (
                                            <option
                                                key={category}
                                                value={category}
                                            >
                                                {category}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                        Brand{" "}
                                        <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={formData.brand}
                                        onChange={(e) =>
                                            onInputChange(
                                                "brand",
                                                e.target.value
                                            )
                                        }
                                        required
                                        className={selectStyles}
                                    >
                                        <option value="">Select Brand</option>
                                        {suppliers.map((supplier) => (
                                            <option
                                                key={supplier.id}
                                                value={supplier.name}
                                            >
                                                {supplier.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Buying Unit & Price */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                        Buying Unit{" "}
                                        <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={formData.buying_unit}
                                        onChange={(e) =>
                                            onInputChange(
                                                "buying_unit",
                                                e.target.value
                                            )
                                        }
                                        required
                                        className={selectStyles}
                                    >
                                        <option value="">Select Unit</option>
                                        {BUYING_UNITS.map((unit) => (
                                            <option key={unit} value={unit}>
                                                {unit.charAt(0).toUpperCase() +
                                                    unit.slice(1)}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                        Buying Price (৳){" "}
                                        <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={formData.buying_price}
                                        onChange={(e) =>
                                            onInputChange(
                                                "buying_price",
                                                e.target.value
                                            )
                                        }
                                        required
                                        className={numberInputStyles}
                                        placeholder="0.00"
                                    />
                                </div>
                            </div>

                            {/* Selling Unit & Price */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                        Selling Unit{" "}
                                        <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={formData.selling_unit}
                                        onChange={(e) =>
                                            onInputChange(
                                                "selling_unit",
                                                e.target.value
                                            )
                                        }
                                        required
                                        className={selectStyles}
                                    >
                                        <option value="">Select Unit</option>
                                        {SELLING_UNITS.map((unit) => (
                                            <option key={unit} value={unit}>
                                                {unit.charAt(0).toUpperCase() +
                                                    unit.slice(1)}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                        Selling Price (৳){" "}
                                        <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={formData.selling_price}
                                        onChange={(e) =>
                                            onInputChange(
                                                "selling_price",
                                                e.target.value
                                            )
                                        }
                                        required
                                        className={numberInputStyles}
                                        placeholder="0.00"
                                    />
                                </div>
                            </div>

                            {/* Unit Conversion - Only show when units differ */}
                            {showUnitConversion && (
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                        {formData.selling_unit}s per{" "}
                                        {formData.buying_unit}
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        step="1"
                                        value={
                                            formData.selling_unit_per_buying_unit
                                        }
                                        onChange={(e) =>
                                            onInputChange(
                                                "selling_unit_per_buying_unit",
                                                e.target.value
                                            )
                                        }
                                        className={numberInputStyles}
                                        placeholder="1"
                                    />
                                    <p className="text-xs text-slate-400 mt-1">
                                        How many {formData.selling_unit}s are in
                                        one {formData.buying_unit}?
                                    </p>
                                </div>
                            )}

                            {/* Product photo (stored on the device) */}
                            <ProductPhotoPicker
                                value={formData.image_url}
                                onChange={(v) => onInputChange("image_url", v)}
                            />

                            {/* Description */}
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                    Description
                                </label>
                                <textarea
                                    value={formData.description}
                                    onChange={(e) =>
                                        onInputChange(
                                            "description",
                                            e.target.value
                                        )
                                    }
                                    rows={3}
                                    maxLength={1000}
                                    className={`${inputStyles} resize-none`}
                                    placeholder="Enter product description (optional)"
                                />
                                <p className="text-xs text-slate-400 mt-1">
                                    Optional (max 1000 characters)
                                </p>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={saving}
                                className="w-full sm:w-auto px-6 py-2.5 text-slate-700 bg-white border border-slate-300 rounded-lg font-medium hover:bg-slate-100 transition-colors disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-1"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="w-full sm:w-auto px-6 py-2.5 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg font-medium shadow-sm hover:from-red-600 hover:to-red-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-1"
                            >
                                {saving ? (
                                    <span className="flex items-center justify-center gap-2">
                                        <Loader2
                                            className="h-4 w-4 animate-spin"
                                            aria-hidden="true"
                                        />
                                        Saving...
                                    </span>
                                ) : (
                                    <span className="flex items-center justify-center gap-2">
                                        <Save
                                            className="h-4 w-4"
                                            aria-hidden="true"
                                        />
                                        {editingProduct
                                            ? "Update Product"
                                            : "Save Product"}
                                    </span>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        );
    }
);

ProductModal.displayName = "ProductModal";

export default ProductModal;
