import React, { memo, useCallback, useState } from "react";
import { Package, Edit2, Trash2, Tag, Building2 } from "lucide-react";
import { Product } from "./types";

interface ProductCardProps {
    product: Product;
    onEdit: (product: Product) => void;
    onDelete: (productId: number) => void;
}

/**
 * ProductCard Component
 * Displays a single product with image, details, and action buttons
 * Optimized with memo to prevent unnecessary re-renders
 */
const ProductCard: React.FC<ProductCardProps> = memo(
    ({ product, onEdit, onDelete }) => {
        const [imageError, setImageError] = useState(false);

        // Memoized handlers to prevent re-renders
        const handleEdit = useCallback(
            () => onEdit(product),
            [onEdit, product]
        );
        const handleDelete = useCallback(
            () => onDelete(product.id),
            [onDelete, product.id]
        );
        const handleImageError = useCallback(() => setImageError(true), []);

        // Format currency with BDT symbol
        const formatPrice = (price: number): string => {
            return `৳${price.toLocaleString("en-BD", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 2,
            })}`;
        };

        return (
            <article
                className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-lg hover:border-slate-300 transition-all duration-300 group"
                aria-label={`Product: ${product.name}`}
            >
                {/* Product Image */}
                <div className="aspect-square bg-white flex items-center justify-center relative overflow-hidden">
                    {product.image_url && !imageError ? (
                        <img
                            src={product.image_url}
                            alt={product.name}
                            className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-300"
                            loading="lazy"
                            onError={handleImageError}
                        />
                    ) : (
                        <div className="flex flex-col items-center justify-center text-slate-300">
                            <Package className="h-12 w-12" aria-hidden="true" />
                        </div>
                    )}

                    {/* Category Badge */}
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700 shadow-sm">
                        <Tag className="h-3 w-3" aria-hidden="true" />
                        {product.category}
                    </span>
                </div>

                {/* Product Details */}
                <div className="p-4 space-y-3">
                    {/* Name & Brand */}
                    <div>
                        <h3 className="font-semibold text-slate-900 text-base leading-tight line-clamp-2 mb-1">
                            {product.name}
                        </h3>
                        <div className="flex items-center gap-1 text-xs text-slate-500">
                            <Building2 className="h-3 w-3" aria-hidden="true" />
                            <span>{product.brand}</span>
                        </div>
                    </div>

                    {/* Price Information */}
                    <div className="grid grid-cols-2 gap-3 py-3 border-t border-b border-slate-100">
                        <div>
                            <p className="text-xs text-slate-500 mb-0.5">
                                Buying Price
                            </p>
                            <p className="font-bold text-emerald-600">
                                {formatPrice(product.buying_price)}
                                <span className="text-xs font-normal text-slate-400 ml-1">
                                    /{product.buying_unit}
                                </span>
                            </p>
                        </div>
                        <div className="text-right">
                            <p className="text-xs text-slate-500 mb-0.5">
                                Selling Price
                            </p>
                            <p className="font-bold text-red-600">
                                {formatPrice(product.selling_price)}
                                <span className="text-xs font-normal text-slate-400 ml-1">
                                    /{product.selling_unit}
                                </span>
                            </p>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-2 pt-1">
                        <button
                            onClick={handleEdit}
                            className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-100 transition-colors border border-slate-200 hover:border-slate-300"
                            aria-label={`Edit ${product.name}`}
                        >
                            <Edit2 className="h-4 w-4" aria-hidden="true" />
                            Edit
                        </button>
                        <button
                            onClick={handleDelete}
                            className="p-2 text-slate-400 rounded-lg hover:bg-red-50 hover:text-red-500 transition-colors border border-transparent hover:border-red-200"
                            aria-label={`Delete ${product.name}`}
                        >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            </article>
        );
    }
);

ProductCard.displayName = "ProductCard";

export default ProductCard;
