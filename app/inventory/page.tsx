"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import LayoutWrapper from "@/components/LayoutWrapper";
import { useAuthContext } from "@/context/AuthProvider";
import axios from "axios";
import { saveAndShare } from "@/lib/native";
import { Toaster, toast } from "react-hot-toast";
import {
    Package,
    Search,
    Edit3,
    TrendingUp,
    AlertTriangle,
    CheckCircle,
    XCircle,
    RefreshCw,
    FileText,
    FileSpreadsheet,
    BarChart3,
    X,
} from "lucide-react";

interface InventoryItem {
    product_id: number;
    current_stock: number;
    min_level: number;
    max_level: number | null;
    last_updated: string;
    product_name: string;
    category: string;
    brand: string;
    unit: string;
    selling_price: number;
    purchase_price: number;
}

type StockStatus = "in-stock" | "low-stock" | "out-of-stock" | "overstock";

export default function InventoryPage() {
    const { authToken, isLoading: authLoading } = useAuthContext();
    const [inventory, setInventory] = useState<InventoryItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState<string>("all");
    const [categoryFilter, setCategoryFilter] = useState<string>("all");
    const [brandFilter, setBrandFilter] = useState<string>("all");
    const [manageModal, setManageModal] = useState<InventoryItem | null>(null);
    const [updating, setUpdating] = useState(false);
    const [exporting, setExporting] = useState(false);

    const [manageForm, setManageForm] = useState({
        min_level: 1,
        max_level: null as number | null,
    });

    const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

    const fetchInventory = async () => {
        try {
            setLoading(true);
            if (!authToken) return;

            const response = await axios.get(`${API_BASE_URL}/inventory`, {
                headers: {
                    Authorization: `Bearer ${authToken}`,
                    Accept: "application/json",
                },
                withCredentials: true,
            });

            if (response.data.status) {
                setInventory(response.data.data);
            }
        } catch (err: any) {
            console.error("Error fetching inventory:", err);
            toast.error("Failed to load inventory data");
        } finally {
            setLoading(false);
        }
    };

    const updateInventory = async () => {
        if (!manageModal) return;

        try {
            setUpdating(true);
            if (!authToken) return;

            const response = await axios.put(
                `${API_BASE_URL}/inventory/${manageModal.product_id}`,
                {
                    min_level: manageForm.min_level,
                    max_level: manageForm.max_level,
                },
                {
                    headers: {
                        Authorization: `Bearer ${authToken}`,
                        Accept: "application/json",
                    },
                    withCredentials: true,
                }
            );

            if (response.data.status) {
                setInventory((prev) =>
                    prev.map((item) =>
                        item.product_id === manageModal.product_id
                            ? {
                                  ...item,
                                  min_level: manageForm.min_level,
                                  max_level: manageForm.max_level,
                                  last_updated: new Date().toISOString(),
                              }
                            : item
                    )
                );
                setManageModal(null);
                toast.success("Inventory levels updated successfully");
            }
        } catch (err: any) {
            console.error("Error updating inventory:", err);
            toast.error("Failed to update inventory");
        } finally {
            setUpdating(false);
        }
    };

    const exportToPDF = async () => {
        try {
            setExporting(true);
            if (!authToken) return;

            const response = await axios.get(
                `${API_BASE_URL}/inventory/export/pdf`,
                {
                    headers: {
                        Authorization: `Bearer ${authToken}`,
                        Accept: "application/pdf",
                    },
                    responseType: "blob",
                    withCredentials: true,
                }
            );

            if (response.status === 200 && response.data) {
                await saveAndShare(
`inventory_${new Date().toISOString().split("T")[0]}.pdf`,
response.data as Blob,
"Inventory report"
);
                toast.success("PDF exported successfully");
            }
        } catch (err: any) {
            console.error("Error exporting PDF:", err);
            toast.error("Failed to export PDF");
        } finally {
            setExporting(false);
        }
    };

    const exportToExcel = async () => {
        try {
            setExporting(true);
            if (!authToken) return;

            const response = await axios.get(
                `${API_BASE_URL}/inventory/export/excel`,
                {
                    headers: {
                        Authorization: `Bearer ${authToken}`,
                        Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    },
                    responseType: "blob",
                    withCredentials: true,
                }
            );

            if (response.status === 200 && response.data) {
                await saveAndShare(
`inventory_${new Date().toISOString().split("T")[0]}.xlsx`,
response.data as Blob,
"Inventory report"
);
                toast.success("Excel exported successfully");
            }
        } catch (err: any) {
            console.error("Error exporting Excel:", err);
            toast.error("Failed to export Excel");
        } finally {
            setExporting(false);
        }
    };

    useEffect(() => {
        if (authToken && !authLoading) {
            fetchInventory();
        }
    }, [authToken, authLoading]);

    const getStockStatus = (item: InventoryItem): StockStatus => {
        if (item.current_stock === 0) return "out-of-stock";
        if (item.current_stock < item.min_level) return "low-stock";
        if (item.max_level && item.current_stock > item.max_level)
            return "overstock";
        return "in-stock";
    };

    const getStatusConfig = (status: StockStatus) => {
        switch (status) {
            case "in-stock":
                return {
                    label: "In Stock",
                    textColor: "text-emerald-600",
                    icon: CheckCircle,
                };
            case "low-stock":
                return {
                    label: "Low Stock",
                    textColor: "text-amber-600",
                    icon: AlertTriangle,
                };
            case "out-of-stock":
                return {
                    label: "Out of Stock",
                    textColor: "text-red-600",
                    icon: XCircle,
                };
            case "overstock":
                return {
                    label: "Overstock",
                    textColor: "text-blue-600",
                    icon: TrendingUp,
                };
        }
    };

    const filteredInventory = useMemo(() => {
        return inventory.filter((item) => {
            const matchesSearch =
                item.product_name
                    .toLowerCase()
                    .includes(searchTerm.toLowerCase()) ||
                item.brand.toLowerCase().includes(searchTerm.toLowerCase());
            const status = getStockStatus(item);
            const matchesStatus =
                statusFilter === "all" || status === statusFilter;
            const matchesCategory =
                categoryFilter === "all" || item.category === categoryFilter;
            const matchesBrand =
                brandFilter === "all" || item.brand === brandFilter;
            return (
                matchesSearch &&
                matchesStatus &&
                matchesCategory &&
                matchesBrand
            );
        });
    }, [inventory, searchTerm, statusFilter, categoryFilter, brandFilter]);

    const categories = useMemo(
        () =>
            Array.from(new Set(inventory.map((item) => item.category))).sort(),
        [inventory]
    );

    const brands = useMemo(
        () => Array.from(new Set(inventory.map((item) => item.brand))).sort(),
        [inventory]
    );

    // Stats calculations
    const stats = useMemo(() => {
        const totalItems = inventory.length;
        const totalStockValue = inventory.reduce(
            (sum, item) => sum + item.current_stock * item.selling_price,
            0
        );
        const lowStockCount = inventory.filter(
            (item) => getStockStatus(item) === "low-stock"
        ).length;
        const outOfStockCount = inventory.filter(
            (item) => getStockStatus(item) === "out-of-stock"
        ).length;

        return { totalItems, totalStockValue, lowStockCount, outOfStockCount };
    }, [inventory]);

    // Brand-wise value breakdown
    const brandWiseValue = useMemo(() => {
        return filteredInventory.reduce((acc, item) => {
            const brand = item.brand || "Unknown";
            if (!acc[brand]) acc[brand] = 0;
            acc[brand] += item.current_stock * item.selling_price;
            return acc;
        }, {} as Record<string, number>);
    }, [filteredInventory]);

    const handleManageClick = (item: InventoryItem) => {
        setManageForm({
            min_level: item.min_level,
            max_level: item.max_level,
        });
        setManageModal(item);
    };

    const clearFilters = () => {
        setSearchTerm("");
        setStatusFilter("all");
        setCategoryFilter("all");
        setBrandFilter("all");
    };

    const hasActiveFilters =
        searchTerm ||
        statusFilter !== "all" ||
        categoryFilter !== "all" ||
        brandFilter !== "all";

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
            <Toaster position="top-right" />
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">
                            Inventory Management
                        </h1>
                        <p className="text-slate-500 text-sm mt-1">
                            Track and manage your product stock levels
                        </p>
                    </div>
                    <button
                        onClick={fetchInventory}
                        disabled={loading}
                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-red-500 to-red-600 rounded-xl hover:from-red-600 hover:to-red-700 shadow-md transition-all"
                    >
                        <RefreshCw
                            className={`h-4 w-4 ${
                                loading ? "animate-spin" : ""
                            }`}
                        />
                        Refresh
                    </button>
                </div>

                {/* Filters */}
                <div className="bg-white rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-col lg:flex-row gap-4">
                        {/* Search */}
                        <div className="flex-1 relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search by product name or brand..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 focus:bg-white transition-all"
                            />
                        </div>

                        {/* Filter Dropdowns */}
                        <div className="flex flex-wrap gap-3">
                            <select
                                value={statusFilter}
                                onChange={(e) =>
                                    setStatusFilter(e.target.value)
                                }
                                className="px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 transition-all"
                            >
                                <option value="all">All Status</option>
                                <option value="in-stock">In Stock</option>
                                <option value="low-stock">Low Stock</option>
                                <option value="out-of-stock">
                                    Out of Stock
                                </option>
                                <option value="overstock">Overstock</option>
                            </select>

                            <select
                                value={categoryFilter}
                                onChange={(e) =>
                                    setCategoryFilter(e.target.value)
                                }
                                className="px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 transition-all"
                            >
                                <option value="all">All Categories</option>
                                {categories.map((cat) => (
                                    <option key={cat} value={cat}>
                                        {cat}
                                    </option>
                                ))}
                            </select>

                            <select
                                value={brandFilter}
                                onChange={(e) => setBrandFilter(e.target.value)}
                                className="px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 transition-all"
                            >
                                <option value="all">All Brands</option>
                                {brands.map((brand) => (
                                    <option key={brand} value={brand}>
                                        {brand}
                                    </option>
                                ))}
                            </select>

                            {hasActiveFilters && (
                                <button
                                    onClick={clearFilters}
                                    className="inline-flex items-center gap-1 px-3 py-2.5 text-sm text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                                >
                                    <X className="h-4 w-4" />
                                    Clear
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Main Content Grid */}
                <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
                    {/* Inventory Table */}
                    <div className="xl:col-span-3 bg-white rounded-xl border border-slate-200 overflow-hidden">
                        <div className="p-4 border-b border-slate-200">
                            <h2 className="text-lg font-semibold text-slate-800">
                                Product Inventory
                            </h2>
                            <p className="text-sm text-slate-500 mt-0.5">
                                {filteredInventory.length} of {inventory.length}{" "}
                                products
                            </p>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-slate-50">
                                    <tr>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">
                                            Product
                                        </th>
                                        <th className="px-4 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">
                                            Category
                                        </th>
                                        <th className="px-4 py-3 text-center text-xs font-medium text-slate-600 uppercase tracking-wider">
                                            Stock
                                        </th>
                                        <th className="px-4 py-3 text-center text-xs font-medium text-slate-600 uppercase tracking-wider">
                                            Min / Max
                                        </th>
                                        <th className="px-4 py-3 text-right text-xs font-medium text-slate-600 uppercase tracking-wider">
                                            Price
                                        </th>
                                        <th className="px-4 py-3 text-center text-xs font-medium text-slate-600 uppercase tracking-wider">
                                            Status
                                        </th>
                                        <th className="px-4 py-3 text-center text-xs font-medium text-slate-600 uppercase tracking-wider">
                                            Action
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {filteredInventory.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={7}
                                                className="px-4 py-12 text-center"
                                            >
                                                <Package className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                                                <p className="text-slate-500 font-medium">
                                                    No products found
                                                </p>
                                                <p className="text-slate-400 text-sm mt-1">
                                                    Try adjusting your search or
                                                    filters
                                                </p>
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredInventory.map((item) => {
                                            const status = getStockStatus(item);
                                            const statusConfig =
                                                getStatusConfig(status);
                                            const StatusIcon =
                                                statusConfig.icon;

                                            return (
                                                <tr
                                                    key={item.product_id}
                                                    className="hover:bg-slate-50 transition-colors"
                                                >
                                                    <td className="px-4 py-3">
                                                        <div>
                                                            <p className="font-medium text-slate-800">
                                                                {
                                                                    item.product_name
                                                                }
                                                            </p>
                                                            <p className="text-xs text-slate-500">
                                                                {item.brand} •{" "}
                                                                {item.unit}
                                                            </p>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <span className="text-sm text-slate-700">
                                                            {item.category}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-center">
                                                        <span
                                                            className={`font-bold ${
                                                                status ===
                                                                "out-of-stock"
                                                                    ? "text-red-600"
                                                                    : status ===
                                                                      "low-stock"
                                                                    ? "text-amber-600"
                                                                    : "text-slate-800"
                                                            }`}
                                                        >
                                                            {Math.floor(
                                                                item.current_stock
                                                            )}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-center">
                                                        <span className="text-sm text-slate-600">
                                                            {item.min_level} /{" "}
                                                            {item.max_level ||
                                                                "∞"}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        <span className="font-medium text-slate-800">
                                                            ৳
                                                            {item.selling_price.toLocaleString(
                                                                "en-BD"
                                                            )}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex justify-center">
                                                            <span
                                                                className={`inline-flex items-center gap-1 text-sm font-medium ${statusConfig.textColor}`}
                                                            >
                                                                <StatusIcon className="h-4 w-4" />
                                                                {
                                                                    statusConfig.label
                                                                }
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex justify-center">
                                                            <button
                                                                onClick={() =>
                                                                    handleManageClick(
                                                                        item
                                                                    )
                                                                }
                                                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                            >
                                                                <Edit3 className="h-3.5 w-3.5" />
                                                                Manage
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Brand-wise Stock Value Sidebar */}
                    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                        <div className="p-4 border-b border-slate-200">
                            <div className="flex items-center gap-2">
                                <BarChart3 className="h-5 w-5 text-amber-500" />
                                <h2 className="text-lg font-semibold text-slate-800">
                                    Brand Values
                                </h2>
                            </div>
                        </div>

                        <div className="p-4 space-y-3 max-h-[500px] overflow-y-auto">
                            {Object.entries(brandWiseValue)
                                .sort((a, b) => b[1] - a[1])
                                .map(([brand, value]) => (
                                    <div
                                        key={brand}
                                        className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                                    >
                                        <span className="text-sm font-medium text-slate-700 truncate flex-1">
                                            {brand}
                                        </span>
                                        <span className="text-sm font-bold text-slate-800 ml-2">
                                            ৳{value.toLocaleString("en-BD")}
                                        </span>
                                    </div>
                                ))}

                            {Object.keys(brandWiseValue).length === 0 && (
                                <p className="text-sm text-slate-500 text-center py-4">
                                    No data available
                                </p>
                            )}
                        </div>

                        <div className="p-4 border-t border-slate-200 bg-gradient-to-r from-amber-50 to-yellow-50">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-slate-600">
                                    Total Value
                                </span>
                                <span className="text-lg font-bold text-amber-600">
                                    ৳
                                    {Object.values(brandWiseValue)
                                        .reduce((a, b) => a + b, 0)
                                        .toLocaleString("en-BD")}
                                </span>
                            </div>
                        </div>

                        {/* Export Buttons */}
                        <div className="p-4 border-t border-slate-200">
                            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-3">
                                Export Inventory
                            </p>
                            <div className="flex flex-col gap-2">
                                <button
                                    onClick={exportToPDF}
                                    disabled={exporting}
                                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors disabled:opacity-50"
                                >
                                    <FileText className="h-4 w-4 text-red-500" />
                                    Download PDF
                                </button>
                                <button
                                    onClick={exportToExcel}
                                    disabled={exporting}
                                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors disabled:opacity-50"
                                >
                                    <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
                                    Download Excel
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Manage Modal */}
                {manageModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center">
                        <div
                            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                            onClick={() => setManageModal(null)}
                        />
                        <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
                            {/* Modal Header */}
                            <div className="px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-white">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-lg font-semibold text-slate-800">
                                        Manage Stock Levels
                                    </h3>
                                    <button
                                        onClick={() => setManageModal(null)}
                                        className="p-1 text-slate-400 hover:text-slate-600 transition-colors"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>
                            </div>

                            {/* Modal Body */}
                            <div className="p-6 space-y-5">
                                {/* Product Info */}
                                <div className="p-4 bg-slate-50 rounded-xl">
                                    <p className="text-sm text-slate-500">
                                        Product
                                    </p>
                                    <p className="font-semibold text-slate-800 mt-0.5">
                                        {manageModal.product_name}
                                    </p>
                                    <p className="text-xs text-slate-500 mt-1">
                                        {manageModal.brand} •{" "}
                                        {manageModal.category} •{" "}
                                        {manageModal.unit}
                                    </p>
                                </div>

                                {/* Current Stock */}
                                <div className="flex items-center justify-between p-4 bg-amber-50 rounded-xl">
                                    <span className="text-sm text-slate-600">
                                        Current Stock
                                    </span>
                                    <span className="font-bold text-amber-600">
                                        {Math.floor(manageModal.current_stock)}{" "}
                                        {manageModal.unit}
                                    </span>
                                </div>

                                {/* Min/Max Inputs */}
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                            Minimum Level
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={manageForm.min_level}
                                            onChange={(e) =>
                                                setManageForm({
                                                    ...manageForm,
                                                    min_level:
                                                        parseInt(
                                                            e.target.value
                                                        ) || 1,
                                                })
                                            }
                                            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 transition-all"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                            Maximum Level
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={manageForm.max_level || ""}
                                            onChange={(e) =>
                                                setManageForm({
                                                    ...manageForm,
                                                    max_level: e.target.value
                                                        ? parseInt(
                                                              e.target.value
                                                          )
                                                        : null,
                                                })
                                            }
                                            placeholder="No limit"
                                            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 transition-all"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Modal Footer */}
                            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-3">
                                <button
                                    onClick={() => setManageModal(null)}
                                    disabled={updating}
                                    className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={updateInventory}
                                    disabled={updating}
                                    className="px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-red-500 to-red-600 rounded-xl hover:from-red-600 hover:to-red-700 shadow-md transition-all disabled:opacity-50"
                                >
                                    {updating ? "Updating..." : "Update Levels"}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </LayoutWrapper>
    );
}
