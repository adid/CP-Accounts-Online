"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import LayoutWrapper from "@/components/LayoutWrapper";
import ProductsStep from "@/components/purchase/ProductsStep";
import ReviewStep from "@/components/purchase/ReviewStep";
import {
    DiscountType,
    LineItem,
    Product,
    Supplier,
} from "@/components/purchase/types";
import { useAuthContext } from "@/context/AuthProvider";
import axios from "axios";
import toast from "react-hot-toast";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export default function PurchaseInboundPage() {
    const router = useRouter();
    const { authToken, isLoading: authLoading } = useAuthContext();

    // State
    const [step, setStep] = useState<"products" | "review">("products");
    const [products, setProducts] = useState<Product[]>([]);
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(
        null
    );
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [items, setItems] = useState<LineItem[]>([]);
    const [overallType, setOverallType] = useState<DiscountType>("none");
    const [overallValue, setOverallValue] = useState(0);
    const [extras, setExtras] = useState(0);
    const [submitting, setSubmitting] = useState(false);
    const [date, setDate] = useState("");

    // Fetch products by category
    const fetchProducts = useCallback(
        async (supplierCategory?: string) => {
            if (!authToken) return;

            try {
                const params = supplierCategory
                    ? `?category=${encodeURIComponent(supplierCategory)}`
                    : "";
                const response = await axios.get(
                    `${API_BASE_URL}/products${params}`,
                    {
                        headers: {
                            Authorization: `Bearer ${authToken}`,
                            Accept: "application/json",
                        },
                        withCredentials: true,
                    }
                );

                if (response.data.status) {
                    const mappedProducts: Product[] =
                        response.data.data.data.map((product: any) => ({
                            id: product.id.toString(),
                            name: product.name,
                            brand: product.brand,
                            type: product.buying_unit || product.unit,
                            category: product.category,
                            unitCost: parseFloat(product.buying_price) || 0,
                            unit: product.buying_unit || product.unit || "",
                            buying_unit:
                                product.buying_unit || product.unit || "",
                            selling_unit: product.selling_unit || "",
                            selling_unit_per_buying_unit:
                                product.selling_unit_per_buying_unit
                                    ? parseFloat(
                                          product.selling_unit_per_buying_unit
                                      )
                                    : undefined,
                            description: product.description || "",
                            image: product.image_url || "",
                        }));
                    setProducts(mappedProducts);
                }
            } catch (err: any) {
                console.error("Error fetching products:", err);
                setError(
                    err.response?.data?.message || "Failed to load products."
                );
            }
        },
        [authToken]
    );

    // Fetch suppliers
    const fetchSuppliers = useCallback(async () => {
        if (!authToken) return;

        try {
            const response = await axios.get(`${API_BASE_URL}/supplier`, {
                headers: {
                    Authorization: `Bearer ${authToken}`,
                    Accept: "application/json",
                },
                withCredentials: true,
            });

            if (response.data.status) {
                const mappedSuppliers: Supplier[] = response.data.data.map(
                    (supplier: any) => ({
                        id: supplier.id.toString(),
                        name: supplier.name,
                        address: supplier.address || "N/A",
                        category: supplier.category || "General",
                        phone: supplier.phone || undefined,
                    })
                );
                setSuppliers(mappedSuppliers);

                // Check for pre-selected supplier
                const selectedFromStorage =
                    localStorage.getItem("selected_supplier");
                if (selectedFromStorage) {
                    try {
                        const storedSupplier = JSON.parse(selectedFromStorage);
                        const matchingSupplier = mappedSuppliers.find(
                            (s) => s.id === storedSupplier.id
                        );
                        if (matchingSupplier) {
                            setSelectedSupplier(matchingSupplier);
                            await fetchProducts(matchingSupplier.category);
                        } else if (mappedSuppliers.length > 0) {
                            setSelectedSupplier(mappedSuppliers[0]);
                            await fetchProducts(mappedSuppliers[0].category);
                        }
                        localStorage.removeItem("selected_supplier");
                    } catch {
                        if (mappedSuppliers.length > 0) {
                            setSelectedSupplier(mappedSuppliers[0]);
                            await fetchProducts(mappedSuppliers[0].category);
                        }
                        localStorage.removeItem("selected_supplier");
                    }
                } else if (mappedSuppliers.length > 0) {
                    setSelectedSupplier(mappedSuppliers[0]);
                    await fetchProducts(mappedSuppliers[0].category);
                }
            }
        } catch (err: any) {
            console.error("Error fetching suppliers:", err);
            setError(
                err.response?.data?.message || "Failed to load suppliers."
            );
        }
    }, [authToken, fetchProducts]);

    // Load data on mount
    useEffect(() => {
        const loadData = async () => {
            if (!authToken || authLoading) return;
            setLoading(true);
            setError("");
            await fetchSuppliers();
            setLoading(false);
        };
        loadData();
    }, [authToken, authLoading, fetchSuppliers]);

    // Handle supplier change
    const handleSupplierChange = async (supplierId: string) => {
        const supplier = suppliers.find((s) => s.id === supplierId);
        if (supplier) {
            setSelectedSupplier(supplier);
            setLoading(true);
            await fetchProducts(supplier.category);
            setLoading(false);
        }
    };

    // Navigation
    const canNavigate = (target: "products" | "review") => {
        if (target === "products") return true;
        return items.length > 0;
    };

    const goToStep = (target: "products" | "review") => {
        if (!canNavigate(target)) {
            toast.error("Please add at least one product first.");
            return;
        }
        setStep(target);
    };

    // Item management
    const removeItem = (idx: number) =>
        setItems((prev) => prev.filter((_, i) => i !== idx));

    const adjustQty = (idx: number, delta: number) =>
        setItems((prev) =>
            prev.map((it, i) =>
                i === idx
                    ? { ...it, qty: Math.max((it.qty || 0) + delta, 0) }
                    : it
            )
        );

    const updateItem = (
        idx: number,
        key: keyof LineItem,
        value: LineItem[keyof LineItem]
    ) =>
        setItems((prev) =>
            prev.map((it, i) => (i === idx ? { ...it, [key]: value } : it))
        );

    const addItemFromProducts = (item: LineItem) => {
        setItems((prev) => {
            const existingIndex = prev.findIndex(
                (it) => it.product === item.product
            );
            if (existingIndex !== -1) {
                const updated = [...prev];
                updated[existingIndex] = {
                    ...updated[existingIndex],
                    qty: updated[existingIndex].qty + item.qty,
                };
                return updated;
            }
            return [item, ...prev];
        });
    };

    // Save purchase
    const savePurchase = async () => {
        if (!selectedSupplier) {
            toast.error("Please select a supplier");
            return;
        }
        if (items.length === 0) {
            toast.error("Please add at least one product");
            return;
        }

        setSubmitting(true);
        setError("");

        try {
            const clamp = (n: number, min = 0, max = Number.MAX_SAFE_INTEGER) =>
                Math.min(Math.max(n, min), max);
            const lineTotal = (it: LineItem) =>
                clamp(it.qty, 0) * clamp(it.unitCost, 0);
            const productCost = items.reduce((s, it) => s + lineTotal(it), 0);
            const subtotal = productCost + extras;
            const overallDiscount =
                overallType === "percent"
                    ? (subtotal * clamp(overallValue, 0, 100)) / 100
                    : overallType === "amount"
                    ? Math.min(clamp(overallValue), subtotal)
                    : 0;

            const productsData = items.map((item) => {
                const product = products.find((p) => p.name === item.product);
                if (!product)
                    throw new Error(`Product not found: ${item.product}`);
                const itemTotal = item.qty * item.unitCost;
                return {
                    product_id: parseInt(product.id),
                    quantity: item.qty,
                    unit_price: item.unitCost,
                    total: itemTotal,
                };
            });

            const payload: any = {
                supplier_id: parseInt(selectedSupplier.id),
                extras: extras,
                subtotal: subtotal,
                discount: overallDiscount,
                products: productsData,
            };
            if (date) payload.date = date;

            const response = await axios.post(
                `${API_BASE_URL}/purchase`,
                payload,
                {
                    headers: {
                        Authorization: `Bearer ${authToken}`,
                        Accept: "application/json",
                        "Content-Type": "application/json",
                    },
                    withCredentials: true,
                }
            );

            if (response.data.status) {
                const purchaseData = response.data.data;
                const username =
                    purchaseData.user?.username ||
                    JSON.parse(localStorage.getItem("authUser") || "{}")
                        ?.username ||
                    "Unknown";

                const record = {
                    supplier: selectedSupplier.name,
                    supplierPhone:
                        suppliers.find((s) => s.id === selectedSupplier.id)
                            ?.phone || "N/A",
                    supplierAddress:
                        suppliers.find((s) => s.id === selectedSupplier.id)
                            ?.address || "N/A",
                    username,
                    date: date || new Date().toISOString(),
                    items,
                    purchaseId: `PO-${purchaseData.id
                        .toString()
                        .padStart(6, "0")}`,
                    totals: {
                        productCost,
                        extras,
                        subtotal,
                        overallType,
                        overallValue,
                        overallDiscount,
                        grandTotal: Math.max(subtotal - overallDiscount, 0),
                    },
                };
                localStorage.setItem("last_purchase", JSON.stringify(record));
                router.push("/purchase/confirmed");
            }
        } catch (err: any) {
            console.error("Error submitting purchase:", err);
            setError(
                err.response?.data?.message ||
                    err.message ||
                    "Failed to submit purchase."
            );
        } finally {
            setSubmitting(false);
        }
    };

    if (loading || authLoading) {
        return (
            <LayoutWrapper>
                <div className="flex items-center justify-center min-h-96">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
                </div>
            </LayoutWrapper>
        );
    }

    return (
        <LayoutWrapper>
            <div className="max-w-6xl mx-auto space-y-6">
                {error && (
                    <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center gap-2">
                        <AlertCircle className="h-5 w-5 shrink-0" />
                        <p>{error}</p>
                    </div>
                )}

                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <h1 className="text-2xl font-bold text-slate-800">
                        Create Purchase Order
                    </h1>
                    <nav
                        className="flex items-center gap-2"
                        aria-label="Purchase steps"
                    >
                        <button
                            onClick={() => goToStep("products")}
                            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                                step === "products"
                                    ? "bg-red-500 text-white shadow-md"
                                    : "text-slate-600 hover:bg-slate-100"
                            }`}
                        >
                            1. Products
                        </button>
                        <span className="text-slate-300">→</span>
                        <button
                            onClick={() => goToStep("review")}
                            disabled={!canNavigate("review")}
                            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                                step === "review"
                                    ? "bg-red-500 text-white shadow-md"
                                    : "text-slate-600 hover:bg-slate-100"
                            } ${
                                !canNavigate("review")
                                    ? "opacity-40 cursor-not-allowed"
                                    : ""
                            }`}
                        >
                            2. Review
                        </button>
                    </nav>
                </div>

                {/* Supplier Selection */}
                {step === "products" && (
                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            Select Supplier{" "}
                            <span className="text-red-500">*</span>
                        </label>
                        <select
                            value={selectedSupplier?.id || ""}
                            onChange={(e) =>
                                handleSupplierChange(e.target.value)
                            }
                            className="w-full rounded-xl border-0 bg-slate-100/80 px-4 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/50 transition-all"
                        >
                            <option value="">Choose a supplier</option>
                            {suppliers.map((supplier) => (
                                <option key={supplier.id} value={supplier.id}>
                                    {supplier.name}
                                </option>
                            ))}
                        </select>
                        {selectedSupplier && (
                            <p className="mt-2 text-xs text-slate-500">
                                Category:{" "}
                                <span className="font-medium text-red-600">
                                    {selectedSupplier.category}
                                </span>
                                {" · "}Products filtered by supplier category
                            </p>
                        )}
                    </div>
                )}

                {/* Steps Content */}
                {step === "products" && (
                    <ProductsStep
                        supplier={
                            selectedSupplier?.name || "No supplier selected"
                        }
                        supplierCategory={selectedSupplier?.category}
                        products={products}
                        items={items}
                        onRemoveItem={removeItem}
                        onAddItem={addItemFromProducts}
                        onNext={() => setStep("review")}
                    />
                )}

                {step === "review" && (
                    <ReviewStep
                        supplier={
                            selectedSupplier?.name || "No supplier selected"
                        }
                        items={items}
                        updateItem={updateItem}
                        adjustQty={adjustQty}
                        removeItem={removeItem}
                        overallType={overallType}
                        setOverallType={(t) =>
                            setOverallType(t as DiscountType)
                        }
                        overallValue={overallValue}
                        setOverallValue={(n) => setOverallValue(Number(n) || 0)}
                        extras={extras}
                        setExtras={(n) => setExtras(Number(n) || 0)}
                        date={date}
                        setDate={setDate}
                        onSave={savePurchase}
                        submitting={submitting}
                    />
                )}
            </div>
        </LayoutWrapper>
    );
}
