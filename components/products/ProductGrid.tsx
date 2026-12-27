import React, { memo } from "react";
import {
    Package,
    Plus,
    SearchX,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";
import ProductCard from "./ProductCard";
import { Product } from "./types";

interface PaginationInfo {
    currentPage: number;
    lastPage: number;
    total: number;
    perPage: number;
}

interface ProductGridProps {
    products: Product[];
    onEdit: (product: Product) => void;
    onDelete: (productId: number) => void;
    onAddProduct: () => void;
    searchTerm: string;
    selectedCategory: string;
    pagination: PaginationInfo;
    onPageChange: (page: number) => void;
}

/**
 * Empty State Component
 * Displayed when no products match the current filters
 */
const EmptyState = memo<{
    hasFilters: boolean;
    onAddProduct: () => void;
}>(({ hasFilters, onAddProduct }) => (
    <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-100 mb-4">
            {hasFilters ? (
                <SearchX
                    className="h-8 w-8 text-slate-400"
                    aria-hidden="true"
                />
            ) : (
                <Package
                    className="h-8 w-8 text-slate-400"
                    aria-hidden="true"
                />
            )}
        </div>

        <h3 className="text-xl font-semibold text-slate-900 mb-2">
            {hasFilters ? "No products found" : "No products yet"}
        </h3>

        <p className="text-slate-500 mb-6 max-w-md mx-auto">
            {hasFilters
                ? "Try adjusting your search or filter criteria to find what you're looking for."
                : "Get started by adding your first product to the catalog."}
        </p>

        {!hasFilters && (
            <button
                onClick={onAddProduct}
                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg font-medium shadow-md hover:from-red-600 hover:to-red-700 transition-all focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
            >
                <Plus className="h-5 w-5" aria-hidden="true" />
                Add Your First Product
            </button>
        )}
    </div>
));
EmptyState.displayName = "EmptyState";

/**
 * Pagination Component
 */
const Pagination = memo<{
    pagination: PaginationInfo;
    onPageChange: (page: number) => void;
}>(({ pagination, onPageChange }) => {
    const { currentPage, lastPage, total, perPage } = pagination;

    if (lastPage <= 1) return null;

    const startItem = (currentPage - 1) * perPage + 1;
    const endItem = Math.min(currentPage * perPage, total);

    // Generate page numbers to show
    const getPageNumbers = () => {
        const pages: (number | string)[] = [];
        const maxVisible = 5;

        if (lastPage <= maxVisible) {
            for (let i = 1; i <= lastPage; i++) pages.push(i);
        } else {
            if (currentPage <= 3) {
                for (let i = 1; i <= 4; i++) pages.push(i);
                pages.push("...", lastPage);
            } else if (currentPage >= lastPage - 2) {
                pages.push(1, "...");
                for (let i = lastPage - 3; i <= lastPage; i++) pages.push(i);
            } else {
                pages.push(
                    1,
                    "...",
                    currentPage - 1,
                    currentPage,
                    currentPage + 1,
                    "...",
                    lastPage
                );
            }
        }
        return pages;
    };

    return (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 pt-6 border-t border-slate-200">
            <p className="text-sm text-slate-500">
                Showing{" "}
                <span className="font-medium text-slate-700">{startItem}</span>{" "}
                to <span className="font-medium text-slate-700">{endItem}</span>{" "}
                of <span className="font-medium text-slate-700">{total}</span>{" "}
                products
            </p>

            <div className="flex items-center gap-1">
                <button
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    aria-label="Previous page"
                >
                    <ChevronLeft className="h-5 w-5" />
                </button>

                {getPageNumbers().map((page, idx) =>
                    typeof page === "number" ? (
                        <button
                            key={idx}
                            onClick={() => onPageChange(page)}
                            className={`min-w-[40px] h-10 rounded-lg text-sm font-medium transition-colors ${
                                page === currentPage
                                    ? "bg-red-500 text-white"
                                    : "text-slate-600 hover:bg-slate-100"
                            }`}
                        >
                            {page}
                        </button>
                    ) : (
                        <span key={idx} className="px-2 text-slate-400">
                            ...
                        </span>
                    )
                )}

                <button
                    onClick={() => onPageChange(currentPage + 1)}
                    disabled={currentPage === lastPage}
                    className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    aria-label="Next page"
                >
                    <ChevronRight className="h-5 w-5" />
                </button>
            </div>
        </div>
    );
});
Pagination.displayName = "Pagination";

/**
 * ProductGrid Component
 * Displays a responsive grid of product cards or empty state
 */
const ProductGrid: React.FC<ProductGridProps> = memo(
    ({
        products,
        onEdit,
        onDelete,
        onAddProduct,
        searchTerm,
        selectedCategory,
        pagination,
        onPageChange,
    }) => {
        const hasFilters = Boolean(searchTerm || selectedCategory);

        if (products.length === 0) {
            return (
                <EmptyState
                    hasFilters={hasFilters}
                    onAddProduct={onAddProduct}
                />
            );
        }

        return (
            <section aria-label="Product catalog">
                {/* Product Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {products.map((product) => (
                        <ProductCard
                            key={product.id}
                            product={product}
                            onEdit={onEdit}
                            onDelete={onDelete}
                        />
                    ))}
                </div>

                {/* Pagination */}
                <Pagination
                    pagination={pagination}
                    onPageChange={onPageChange}
                />
            </section>
        );
    }
);

ProductGrid.displayName = "ProductGrid";

export default ProductGrid;
