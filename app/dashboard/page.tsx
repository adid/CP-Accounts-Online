"use client";

import LayoutWrapper from "@/components/LayoutWrapper";
import Link from "next/link";
import { useAuthContext } from "@/context/AuthProvider";
import { useState, useEffect, useMemo } from "react";
import axios from "@/lib/axios";
import toast, { Toaster } from "react-hot-toast";
import PaymentModal from "@/components/purchase/PaymentModal";
import {
    Package,
    ShoppingCart,
    BarChart3,
    Wallet,
    TrendingUp,
    TrendingDown,
    AlertTriangle,
    Users,
    Calendar,
    ArrowRight,
    RefreshCw,
    Loader2,
    Receipt,
    Building2,
    Boxes,
    DollarSign,
} from "lucide-react";

interface SupplierDue {
    id: number;
    name: string;
    dues: number;
    phone: string | null;
}

interface DashboardData {
    inventory: {
        totalProducts: number;
        totalStock: number;
        lowStockCount: number;
        outOfStockCount: number;
    };
    sales: {
        todaySales: number;
        monthSales: number;
        lastSaleDate: string | null;
    };
    purchases: {
        totalPurchases: number;
        monthPurchases: number;
        pendingDues: number;
    };
    accounts: {
        cashBalance: number;
        bankBalance: number;
        totalSupplierDues: number;
        suppliersWithDues: number;
        suppliersList: SupplierDue[];
    };
}

export default function DashboardPage() {
    const { user } = useAuthContext();
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<DashboardData | null>(null);
    const [refreshing, setRefreshing] = useState(false);
    const [selectedSupplierForPayment, setSelectedSupplierForPayment] =
        useState<SupplierDue | null>(null);

    const greeting = useMemo(() => {
        const h = new Date().getHours();
        if (h < 12) return "Good Morning";
        if (h < 17) return "Good Afternoon";
        return "Good Evening";
    }, []);

    const today = new Date().toLocaleDateString("en-IN", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
    });

    const fetchDashboardData = async () => {
        try {
            setRefreshing(true);

            // Fetch all data in parallel
            const [inventoryRes, salesRes, accountsRes, purchasesRes] =
                await Promise.allSettled([
                    axios.get("/inventory"),
                    axios.get("/sales", {
                        params: {
                            month: new Date().toISOString().slice(0, 7),
                        },
                    }),
                    axios.get("/accounts/dashboard"),
                    axios.get("/purchase"),
                ]);

            // Process inventory data
            let inventoryData = {
                totalProducts: 0,
                totalStock: 0,
                lowStockCount: 0,
                outOfStockCount: 0,
            };
            if (
                inventoryRes.status === "fulfilled" &&
                inventoryRes.value?.data?.data
            ) {
                const items = inventoryRes.value.data.data;
                inventoryData.totalProducts = items.length;
                inventoryData.totalStock = items.reduce(
                    (sum: number, item: any) => sum + Number(item.current_stock || 0),
                    0,
                );
                inventoryData.lowStockCount = items.filter(
                    (item: any) =>
                        Number(item.current_stock) > 0 && Number(item.current_stock) <= 10,
                ).length;
                inventoryData.outOfStockCount = items.filter(
                    (item: any) => Number(item.current_stock) === 0,
                ).length;
            }

            // Process sales data
            let salesData = {
                todaySales: 0,
                monthSales: 0,
                lastSaleDate: null as string | null,
            };
            if (salesRes.status === "fulfilled" && salesRes.value?.data) {
                const sales = salesRes.value.data;
                const todayStr = new Date().toISOString().split("T")[0];
                const todaySale = sales.find((s: any) => {
                    const saleDate =
                        typeof s.date === "string"
                            ? s.date.split("T")[0]
                            : s.date;
                    return saleDate === todayStr;
                });
                salesData.todaySales = todaySale
                    ? parseFloat(todaySale.total_sales) || 0
                    : 0;
                salesData.monthSales = sales.reduce(
                    (sum: number, s: any) =>
                        sum + (parseFloat(s.total_sales) || 0),
                    0,
                );
                if (sales.length > 0) {
                    salesData.lastSaleDate = sales[0].date;
                }
            }

            // Process accounts data
            let accountsData = {
                cashBalance: 0,
                bankBalance: 0,
                totalSupplierDues: 0,
                suppliersWithDues: 0,
                suppliersList: [] as SupplierDue[],
            };
            if (accountsRes.status === "fulfilled" && accountsRes.value?.data) {
                const acc = accountsRes.value.data;
                accountsData.cashBalance = acc.cash_balance || 0;
                accountsData.bankBalance = acc.bank_balance || 0;
                accountsData.totalSupplierDues = acc.total_supplier_dues || 0;
                accountsData.suppliersWithDues = acc.suppliers_with_dues || 0;
                accountsData.suppliersList = (acc.suppliers_list || []).map(
                    (s: any) => ({
                        id: s.id,
                        name: s.name,
                        dues: parseFloat(s.dues) || 0,
                        phone: s.phone,
                    }),
                );
            }

            // Process purchases data
            let purchasesData = {
                totalPurchases: 0,
                monthPurchases: 0,
                pendingDues: 0,
            };
            if (
                purchasesRes.status === "fulfilled" &&
                purchasesRes.value?.data?.data
            ) {
                const purchases = purchasesRes.value.data.data;
                purchasesData.totalPurchases = purchases.length;
                const currentMonth = new Date().toISOString().slice(0, 7);
                purchasesData.monthPurchases = purchases.filter((p: any) => {
                    const purchaseDate = p.created_at?.slice(0, 7);
                    return purchaseDate === currentMonth;
                }).length;
                purchasesData.pendingDues = purchases
                    .filter((p: any) => p.payment_status === "due")
                    .reduce(
                        (sum: number, p: any) => sum + (parseFloat(p.due) || 0),
                        0,
                    );
            }

            setData({
                inventory: inventoryData,
                sales: salesData,
                purchases: purchasesData,
                accounts: accountsData,
            });
        } catch (err) {
            console.error("Failed to fetch dashboard data:", err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const quickActions = [
        {
            href: "/sales",
            title: "Daily Sales",
            description: "Record today's sales",
            icon: Receipt,
            color: "from-red-500 to-red-600",
            hoverColor: "hover:from-red-600 hover:to-red-700",
        },
        {
            href: "/purchase/inbound",
            title: "New Purchase",
            description: "Record new purchase",
            icon: ShoppingCart,
            color: "from-emerald-500 to-emerald-600",
            hoverColor: "hover:from-emerald-600 hover:to-emerald-700",
        },
        {
            href: "/inventory",
            title: "Inventory",
            description: "Check stock levels",
            icon: Boxes,
            color: "from-blue-500 to-blue-600",
            hoverColor: "hover:from-blue-600 hover:to-blue-700",
        },
        {
            href: "/accounts",
            title: "Accounts",
            description: "Manage finances",
            icon: Wallet,
            color: "from-amber-500 to-amber-600",
            hoverColor: "hover:from-amber-600 hover:to-amber-700",
        },
    ];

    if (loading) {
        return (
            <LayoutWrapper>
                <div className="flex flex-col items-center justify-center h-96 gap-4">
                    <div className="relative">
                        <div className="absolute inset-0 bg-red-500/20 rounded-full blur-xl animate-pulse" />
                        <Loader2 className="h-12 w-12 animate-spin text-red-600 relative" />
                    </div>
                    <p className="text-slate-600 font-medium">
                        Loading dashboard...
                    </p>
                </div>
            </LayoutWrapper>
        );
    }

    return (
        <LayoutWrapper>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">
                            {greeting},{" "}
                            <span className="text-red-600">
                                {user?.username ?? "User"}
                            </span>
                        </h1>
                        <div className="flex items-center gap-2 text-slate-500 text-sm mt-1">
                            <Calendar className="h-4 w-4" />
                            {today}
                        </div>
                    </div>
                    <button
                        onClick={fetchDashboardData}
                        disabled={refreshing}
                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-red-500 to-red-600 rounded-xl hover:from-red-600 hover:to-red-700 shadow-md transition-all disabled:opacity-50"
                    >
                        <RefreshCw
                            className={`h-4 w-4 ${
                                refreshing ? "animate-spin" : ""
                            }`}
                        />
                        Refresh
                    </button>
                </div>

                {/* Quick Actions */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {quickActions.map((action) => (
                        <Link
                            key={action.href}
                            href={action.href}
                            className={`group relative overflow-hidden bg-gradient-to-r ${action.color} ${action.hoverColor} rounded-xl p-5 text-white shadow-lg transition-all hover:shadow-xl hover:scale-[1.02]`}
                        >
                            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl" />
                            <action.icon className="h-8 w-8 mb-3" />
                            <h3 className="font-semibold text-lg">
                                {action.title}
                            </h3>
                            <p className="text-sm text-white/80 mt-1">
                                {action.description}
                            </p>
                            <ArrowRight className="absolute bottom-4 right-4 h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </Link>
                    ))}
                </div>

                {/* Sales Stats Row */}
                <div className="grid grid-cols-2 gap-4">
                    {/* Today's Sales */}
                    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-red-100 rounded-lg">
                                <TrendingUp className="h-5 w-5 text-red-600" />
                            </div>
                            <div>
                                <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">
                                    Today's Sales
                                </p>
                                <p className="text-xl font-bold text-red-600">
                                    ৳
                                    {(
                                        data?.sales.todaySales || 0
                                    ).toLocaleString()}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Month Sales */}
                    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-100 rounded-lg">
                                <BarChart3 className="h-5 w-5 text-blue-600" />
                            </div>
                            <div>
                                <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">
                                    This Month Sales
                                </p>
                                <p className="text-xl font-bold text-blue-600">
                                    ৳
                                    {(
                                        data?.sales.monthSales || 0
                                    ).toLocaleString()}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Two Column Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Inventory Status */}
                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="bg-gradient-to-r from-blue-500 to-blue-600 px-6 py-4">
                            <div className="flex items-center gap-3">
                                <Boxes className="h-6 w-6 text-white" />
                                <div>
                                    <h3 className="font-semibold text-white">
                                        Inventory Status
                                    </h3>
                                    <p className="text-blue-100 text-sm">
                                        Stock overview
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="p-6 space-y-4">
                            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-blue-100 rounded-lg">
                                        <Package className="h-5 w-5 text-blue-600" />
                                    </div>
                                    <div>
                                        <p className="font-medium text-slate-800">
                                            Total Products
                                        </p>
                                        <p className="text-sm text-slate-500">
                                            Active items in inventory
                                        </p>
                                    </div>
                                </div>
                                <span className="text-2xl font-bold text-blue-600">
                                    {data?.inventory.totalProducts || 0}
                                </span>
                            </div>

                            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-emerald-100 rounded-lg">
                                        <Boxes className="h-5 w-5 text-emerald-600" />
                                    </div>
                                    <div>
                                        <p className="font-medium text-slate-800">
                                            Total Stock
                                        </p>
                                        <p className="text-sm text-slate-500">
                                            Units across all products
                                        </p>
                                    </div>
                                </div>
                                <span className="text-2xl font-bold text-emerald-600">
                                    {(
                                        data?.inventory.totalStock || 0
                                    ).toLocaleString()}
                                </span>
                            </div>

                            {(data?.inventory.lowStockCount || 0) > 0 && (
                                <div className="flex items-center justify-between p-4 bg-orange-50 border border-orange-200 rounded-xl">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-orange-100 rounded-lg">
                                            <AlertTriangle className="h-5 w-5 text-orange-600" />
                                        </div>
                                        <div>
                                            <p className="font-medium text-orange-800">
                                                Low Stock Alert
                                            </p>
                                            <p className="text-sm text-orange-600">
                                                Items need restocking
                                            </p>
                                        </div>
                                    </div>
                                    <span className="text-2xl font-bold text-orange-600">
                                        {data?.inventory.lowStockCount || 0}
                                    </span>
                                </div>
                            )}

                            {(data?.inventory.outOfStockCount || 0) > 0 && (
                                <div className="flex items-center justify-between p-4 bg-red-50 border border-red-200 rounded-xl">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-red-100 rounded-lg">
                                            <AlertTriangle className="h-5 w-5 text-red-600" />
                                        </div>
                                        <div>
                                            <p className="font-medium text-red-800">
                                                Out of Stock
                                            </p>
                                            <p className="text-sm text-red-600">
                                                Items unavailable
                                            </p>
                                        </div>
                                    </div>
                                    <span className="text-2xl font-bold text-red-600">
                                        {data?.inventory.outOfStockCount || 0}
                                    </span>
                                </div>
                            )}

                            <Link
                                href="/inventory"
                                className="block w-full text-center py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-colors"
                            >
                                View Full Inventory
                            </Link>
                        </div>
                    </div>

                    {/* Purchase & Finance Status */}
                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="bg-gradient-to-r from-amber-500 to-amber-600 px-6 py-4">
                            <div className="flex items-center gap-3">
                                <DollarSign className="h-6 w-6 text-white" />
                                <div>
                                    <h3 className="font-semibold text-white">
                                        Finance Overview
                                    </h3>
                                    <p className="text-amber-100 text-sm">
                                        Purchases & payments
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="p-6 space-y-4">
                            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-purple-100 rounded-lg">
                                        <ShoppingCart className="h-5 w-5 text-purple-600" />
                                    </div>
                                    <div>
                                        <p className="font-medium text-slate-800">
                                            Total Purchases
                                        </p>
                                        <p className="text-sm text-slate-500">
                                            All time records
                                        </p>
                                    </div>
                                </div>
                                <span className="text-2xl font-bold text-purple-600">
                                    {data?.purchases.totalPurchases || 0}
                                </span>
                            </div>

                            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-indigo-100 rounded-lg">
                                        <Calendar className="h-5 w-5 text-indigo-600" />
                                    </div>
                                    <div>
                                        <p className="font-medium text-slate-800">
                                            This Month
                                        </p>
                                        <p className="text-sm text-slate-500">
                                            Purchases this month
                                        </p>
                                    </div>
                                </div>
                                <span className="text-2xl font-bold text-indigo-600">
                                    {data?.purchases.monthPurchases || 0}
                                </span>
                            </div>

                            <div className="flex items-center justify-between p-4 bg-amber-50 border border-amber-200 rounded-xl">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-amber-100 rounded-lg">
                                        <TrendingDown className="h-5 w-5 text-amber-600" />
                                    </div>
                                    <div>
                                        <p className="font-medium text-amber-800">
                                            Pending Dues
                                        </p>
                                        <p className="text-sm text-amber-600">
                                            Amount to be paid
                                        </p>
                                    </div>
                                </div>
                                <span className="text-2xl font-bold text-amber-600">
                                    ৳
                                    {(
                                        data?.purchases.pendingDues || 0
                                    ).toLocaleString()}
                                </span>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <Link
                                    href="/purchase"
                                    className="block text-center py-3 bg-purple-600 text-white rounded-xl font-medium hover:bg-purple-700 transition-colors"
                                >
                                    View Purchases
                                </Link>
                                <Link
                                    href="/accounts"
                                    className="block text-center py-3 bg-amber-600 text-white rounded-xl font-medium hover:bg-amber-700 transition-colors"
                                >
                                    Manage Accounts
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Navigation Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Link
                        href="/products"
                        className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md hover:border-slate-300 transition-all group"
                    >
                        <div className="p-3 bg-slate-100 rounded-xl w-fit group-hover:bg-slate-200 transition-colors">
                            <Package className="h-6 w-6 text-slate-600" />
                        </div>
                        <h3 className="font-semibold text-slate-800 mt-3">
                            Products
                        </h3>
                        <p className="text-sm text-slate-500 mt-1">
                            Manage products
                        </p>
                    </Link>

                    <Link
                        href="/purchase"
                        className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md hover:border-slate-300 transition-all group"
                    >
                        <div className="p-3 bg-slate-100 rounded-xl w-fit group-hover:bg-slate-200 transition-colors">
                            <ShoppingCart className="h-6 w-6 text-slate-600" />
                        </div>
                        <h3 className="font-semibold text-slate-800 mt-3">
                            Purchase
                        </h3>
                        <p className="text-sm text-slate-500 mt-1">
                            Supplier orders
                        </p>
                    </Link>

                    <Link
                        href="/sales"
                        className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md hover:border-slate-300 transition-all group"
                    >
                        <div className="p-3 bg-slate-100 rounded-xl w-fit group-hover:bg-slate-200 transition-colors">
                            <Receipt className="h-6 w-6 text-slate-600" />
                        </div>
                        <h3 className="font-semibold text-slate-800 mt-3">
                            Sales
                        </h3>
                        <p className="text-sm text-slate-500 mt-1">
                            Daily tracking
                        </p>
                    </Link>

                    <Link
                        href="/profile"
                        className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md hover:border-slate-300 transition-all group"
                    >
                        <div className="p-3 bg-slate-100 rounded-xl w-fit group-hover:bg-slate-200 transition-colors">
                            <Building2 className="h-6 w-6 text-slate-600" />
                        </div>
                        <h3 className="font-semibold text-slate-800 mt-3">
                            Profile
                        </h3>
                        <p className="text-sm text-slate-500 mt-1">
                            Business info
                        </p>
                    </Link>
                </div>

                {/* Payment Modal */}
                {selectedSupplierForPayment && (
                    <PaymentModal
                        supplierId={selectedSupplierForPayment.id}
                        supplierName={selectedSupplierForPayment.name}
                        totalDue={selectedSupplierForPayment.dues}
                        onClose={() => setSelectedSupplierForPayment(null)}
                        onPaymentSuccess={() => {
                            setSelectedSupplierForPayment(null);
                            fetchDashboardData();
                        }}
                    />
                )}
            </div>
            <Toaster position="top-right" />
        </LayoutWrapper>
    );
}
