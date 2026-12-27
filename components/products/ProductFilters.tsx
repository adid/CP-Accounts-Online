import React, { memo, useCallback } from "react";
import { Search, Filter, X, Plus } from "lucide-react";

interface ProductFiltersProps {
    searchTerm: string;
    selectedCategory: string;
    categories: string[];
    onSearchChange: (value: string) => void;
    onCategoryChange: (value: string) => void;
    onAddProduct: () => void;
}

/**
 * ProductFilters Component
 * Search and filter controls for the product list
 * Optimized with memo and useCallback for performance
 */
const ProductFilters: React.FC<ProductFiltersProps> = memo(
    ({
        searchTerm,
        selectedCategory,
        categories,
        onSearchChange,
        onCategoryChange,
        onAddProduct,
    }) => {
        const handleSearchChange = useCallback(
            (e: React.ChangeEvent<HTMLInputElement>) =>
                onSearchChange(e.target.value),
            [onSearchChange]
        );

        const handleCategoryChange = useCallback(
            (e: React.ChangeEvent<HTMLSelectElement>) =>
                onCategoryChange(e.target.value),
            [onCategoryChange]
        );

        const clearSearch = useCallback(
            () => onSearchChange(""),
            [onSearchChange]
        );

        return (
            <div className="flex flex-col sm:flex-row gap-3 items-center">
                {/* Search Input */}
                <div className="relative group w-full sm:w-64">
                    <Search
                        className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 group-focus-within:text-red-500 transition-colors pointer-events-none"
                        aria-hidden="true"
                    />
                    <input
                        id="product-search"
                        type="text"
                        placeholder="Search products..."
                        value={searchTerm}
                        onChange={handleSearchChange}
                        className="w-full pl-11 pr-10 py-2.5 bg-slate-100/80 border-0 rounded-xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:bg-slate-50 transition-all"
                    />
                    {searchTerm && (
                        <button
                            onClick={clearSearch}
                            className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors"
                            aria-label="Clear search"
                        >
                            <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                    )}
                </div>

                {/* Category Filter */}
                <div className="relative group w-full sm:w-48">
                    <Filter
                        className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 group-focus-within:text-red-500 transition-colors pointer-events-none"
                        aria-hidden="true"
                    />
                    <select
                        id="category-filter"
                        value={selectedCategory}
                        onChange={handleCategoryChange}
                        className="w-full pl-11 pr-10 py-2.5 bg-slate-100/80 border-0 rounded-xl text-slate-800 appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:bg-slate-50 transition-all"
                    >
                        <option value="">Category</option>
                        {categories.map((category) => (
                            <option key={category} value={category}>
                                {category}
                            </option>
                        ))}
                    </select>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                        <svg
                            className="h-4 w-4 text-slate-400"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M19 9l-7 7-7-7"
                            />
                        </svg>
                    </div>
                </div>

                {/* Add Product Button */}
                <button
                    onClick={onAddProduct}
                    className="w-full sm:w-auto sm:ml-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-500 to-red-600 text-white px-5 py-2.5 text-sm font-medium hover:from-red-600 hover:to-red-700 shadow-md transition-all"
                >
                    <Plus className="h-4 w-4" />
                    Add Product
                </button>
            </div>
        );
    }
);

ProductFilters.displayName = "ProductFilters";

export default ProductFilters;
