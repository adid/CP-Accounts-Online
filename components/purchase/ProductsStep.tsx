"use client";

import React, { useMemo, useState } from "react";
import { LineItem, Product } from "./types";

type Props = {
    supplier: string;
    supplierCategory?: string;
    products: Product[];
    items: LineItem[];
    onRemoveItem: (idx: number) => void;
    onAddItem: (item: LineItem) => void;
    onNext: () => void;
};

const clamp = (n: number, min = 0, max = Number.MAX_SAFE_INTEGER) =>
    Math.min(Math.max(n, min), max);

export default function ProductsStep({
    supplier,
    supplierCategory,
    products,
    items,
    onRemoveItem,
    onAddItem,
    onNext,
}: Props) {
    const [productSearch, setProductSearch] = useState("");
    const [fCat, setFCat] = useState("All");
    const [sort, setSort] = useState<"asc" | "desc">("asc");

    // Track quantity for each product
    const [quantities, setQuantities] = useState<Record<string, number>>({});

    const productList = useMemo(() => {
        const list = products
            .filter((p) => {
                const q = productSearch.toLowerCase();
                const okQ =
                    !q ||
                    `${p.name} ${p.brand} ${p.type} ${p.category}`
                        .toLowerCase()
                        .includes(q);
                const okC = fCat === "All" || p.category === fCat;
                // Filter by supplier category - only show products matching supplier's category
                const okSupplierCategory =
                    !supplierCategory ||
                    p.category.toLowerCase() === supplierCategory.toLowerCase();
                return okQ && okC && okSupplierCategory;
            })
            .sort((a, b) =>
                sort === "asc"
                    ? a.unitCost - b.unitCost
                    : b.unitCost - a.unitCost
            );
        return list;
    }, [products, productSearch, fCat, sort]);

    const getQuantity = (productId: string) => quantities[productId] || 1;

    const updateQuantity = (productId: string, qty: number) => {
        setQuantities((prev) => ({ ...prev, [productId]: clamp(qty, 1) }));
    };

    const handleAddProduct = (p: Product) => {
        const qty = getQuantity(p.id);
        // Use buying_unit from product
        const unit = p.buying_unit || p.unit || "unit";
        onAddItem({
            product: p.name,
            uom: unit,
            qty: qty,
            unitCost: p.unitCost,
        });
        // Reset quantity after adding
        setQuantities((prev) => ({ ...prev, [p.id]: 1 }));
    };

    const categories = useMemo(() => {
        const cats = new Set(products.map((p) => p.category));
        return Array.from(cats);
    }, [products]);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
                <div className="rounded-2xl border border-slate-200 bg-white/80 backdrop-blur shadow p-4">
                    <div className="flex items-center justify-between mb-3">
                        <div className="text-lg font-semibold text-slate-800">
                            Select Products
                        </div>
                        <div className="text-sm text-slate-700">
                            Supplier:{" "}
                            <span className="font-medium">{supplier}</span>
                        </div>
                    </div>
                    <input
                        placeholder="Search products..."
                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm mb-3 text-slate-900 placeholder:text-slate-500"
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                    />
                    <div className="flex flex-wrap gap-2 mb-3">
                        <select
                            className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900"
                            value={fCat}
                            onChange={(e) => setFCat(e.target.value)}
                        >
                            <option value="All">Category</option>
                            {categories.map((cat) => (
                                <option key={cat} value={cat}>
                                    {cat}
                                </option>
                            ))}
                        </select>
                        <select
                            className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 ml-auto"
                            value={sort}
                            onChange={(e) =>
                                setSort(e.target.value as "asc" | "desc")
                            }
                        >
                            <option value="asc">Price: Low to High</option>
                            <option value="desc">Price: High to Low</option>
                        </select>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {productList.map((p) => (
                            <div
                                key={p.id}
                                className="rounded-xl border border-slate-200 bg-white p-4 hover:shadow-md transition-shadow"
                            >
                                <div className="flex gap-4">
                                    {/* Product Details */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between gap-3 w-full">
                                            <div className="w-1/2">
                                                <div className="font-semibold text-wrap text-slate-900 text-base mb-1 truncate">
                                                    {p.name}
                                                </div>
                                                <div className="text-sm text-slate-700 mb-1">
                                                    {p.category}
                                                </div>
                                                <div className="text-sm text-slate-700 mb-1">
                                                    {p.brand}
                                                </div>
                                                <div className="text-base font-bold text-red-600 mb-3">
                                                    ৳{p.unitCost.toFixed(2)} /{" "}
                                                    {p.buying_unit ||
                                                        p.unit ||
                                                        p.type ||
                                                        "unit"}
                                                </div>
                                            </div>
                                            {/* Product Image */}
                                            <div className="w-1/2 flex items-center justify-center">
                                                {p.image ? (
                                                    <img
                                                        src={p.image}
                                                        alt={p.name}
                                                        className="w-full h-auto object-contain rounded-lg"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full bg-slate-100 rounded-lg flex items-center justify-center p-4">
                                                        <svg
                                                            className="w-10 h-10 text-slate-400"
                                                            fill="none"
                                                            viewBox="0 0 24 24"
                                                            stroke="currentColor"
                                                        >
                                                            <path
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                                strokeWidth={2}
                                                                d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                                                            />
                                                        </svg>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Quantity Controls and Add Button */}
                                        <div className="flex items-center gap-2">
                                            <div className="flex items-center border border-slate-300 rounded-lg">
                                                <button
                                                    onClick={() =>
                                                        updateQuantity(
                                                            p.id,
                                                            getQuantity(p.id) -
                                                                1
                                                        )
                                                    }
                                                    className="px-3 py-1.5 text-slate-700 hover:bg-slate-50 font-semibold"
                                                    aria-label="Decrease quantity"
                                                >
                                                    −
                                                </button>
                                                <input
                                                    type="number"
                                                    min="1"
                                                    value={getQuantity(p.id)}
                                                    onChange={(e) =>
                                                        updateQuantity(
                                                            p.id,
                                                            parseInt(
                                                                e.target.value
                                                            ) || 1
                                                        )
                                                    }
                                                    className="w-16 text-center border-x border-slate-300 py-1.5 text-slate-900 font-medium focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                                    aria-label="Quantity"
                                                />
                                                <button
                                                    onClick={() =>
                                                        updateQuantity(
                                                            p.id,
                                                            getQuantity(p.id) +
                                                                1
                                                        )
                                                    }
                                                    className="px-3 py-1.5 text-slate-700 hover:bg-slate-50 font-semibold"
                                                    aria-label="Increase quantity"
                                                >
                                                    +
                                                </button>
                                            </div>
                                            <button
                                                className="flex-1 rounded-lg bg-red-600 text-white px-4 py-1.5 text-sm font-semibold hover:bg-red-700 transition-colors ml-8"
                                                onClick={() =>
                                                    handleAddProduct(p)
                                                }
                                            >
                                                Add
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Selected list (preview) */}
            <div className="rounded-2xl border border-slate-200 bg-white/80 backdrop-blur shadow p-4 h-fit">
                <div className="text-lg font-semibold text-slate-800 mb-2">
                    Selected Items
                </div>
                {items.length === 0 && (
                    <div className="text-sm text-slate-700">No items yet.</div>
                )}
                <div className="space-y-2">
                    {items.map((it, idx) => (
                        <div
                            key={idx}
                            className="rounded-lg border border-slate-200 p-3"
                        >
                            <div className="flex items-center justify-between">
                                <div className="font-medium text-slate-800">
                                    {it.product}
                                </div>
                                <button
                                    className="text-red-600"
                                    onClick={() => onRemoveItem(idx)}
                                >
                                    Remove
                                </button>
                            </div>
                            <div className="mt-2 grid grid-cols-3 gap-2 text-sm">
                                <div className="text-slate-800">
                                    Qty: {it.qty}
                                </div>
                                <div className="text-slate-800">
                                    Unit: {it.uom}
                                </div>
                                <div className="text-slate-800">
                                    Cost: {it.unitCost}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
                <button
                    disabled={!items.length}
                    onClick={onNext}
                    className="mt-3 w-full rounded-lg bg-red-600 text-white px-4 py-2.5 font-semibold disabled:opacity-60 hover:bg-red-700 transition-colors"
                >
                    Next: Review
                </button>
            </div>
        </div>
    );
}
