"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Package,
  Search,
  Download,
  X,
  Edit,
  DollarSign,
  Plus,
  Trash2,
  Save,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";
import { useAuthContext } from "@/context/AuthProvider";
import axios from "axios";
import { saveAndShare } from "@/lib/native";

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

interface InventoryResponse {
  message: string;
  status: boolean;
  data: InventoryItem[];
}

export default function InventoryList() {
  const { authToken, isLoading: authLoading } = useAuthContext();
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [manageModal, setManageModal] = useState<InventoryItem | null>(null);
  const [updating, setUpdating] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Form state for managing inventory
  const [manageForm, setManageForm] = useState({
    min_level: 1,
    max_level: null as number | null,
  });

  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

  // Fetch inventory data
  const fetchInventory = async () => {
    try {
      setLoading(true);
      setError("");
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
      setError("Failed to load inventory data");
    } finally {
      setLoading(false);
    }
  };

  // Update inventory levels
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
        // Update local state
        setInventory((prev) =>
          prev.map((item) =>
            item.product_id === manageModal.product_id
              ? { ...item, ...response.data.data }
              : item
          )
        );
        setManageModal(null);
      }
    } catch (err: any) {
      console.error("Error updating inventory:", err);
      setError("Failed to update inventory");
    } finally {
      setUpdating(false);
    }
  };

  // Export inventory to PDF
  const exportToPDF = async () => {
    try {
      setExporting(true);
      setError(""); // Clear any previous errors
      if (!authToken) return;

      const response = await axios.get(`${API_BASE_URL}/inventory/export/pdf`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
          Accept: "application/pdf",
        },
        responseType: "blob",
        withCredentials: true,
      });

      // Check if response is successful
      if (response.status === 200 && response.data) {
        await saveAndShare(
`inventory_${new Date().toISOString().split("T")[0]}.pdf`,
response.data as Blob,
"Inventory report"
);
      } else {
        throw new Error("Invalid response from server");
      }
    } catch (err: any) {
      console.error("Error exporting PDF:", err);
      // Only show error if it's not a successful download
      if (err.response?.status !== 200) {
        setError("Failed to export PDF");
      }
    } finally {
      setExporting(false);
    }
  };

  // Export inventory to Excel
  const exportToExcel = async () => {
    try {
      setExporting(true);
      setError(""); // Clear any previous errors
      if (!authToken) return;

      const response = await axios.get(
        `${API_BASE_URL}/inventory/export/excel`,
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
            Accept:
              "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          },
          responseType: "blob",
          withCredentials: true,
        }
      );

      // Check if response is successful
      if (response.status === 200 && response.data) {
        await saveAndShare(
`inventory_${new Date().toISOString().split("T")[0]}.xlsx`,
response.data as Blob,
"Inventory report"
);
      } else {
        throw new Error("Invalid response from server");
      }
    } catch (err: any) {
      console.error("Error exporting Excel:", err);
      // Only show error if it's not a successful download
      if (err.response?.status !== 200) {
        setError("Failed to export Excel");
      }
    } finally {
      setExporting(false);
    }
  };

  useEffect(() => {
    if (authToken && !authLoading) {
      fetchInventory();
    }
  }, [authToken, authLoading]);

  // Get stock status
  const getStockStatus = (item: InventoryItem): string => {
    if (item.current_stock === 0) return "out-of-stock";
    if (item.current_stock < item.min_level) return "low-stock";
    return "in-stock";
  };

  // Filter inventory
  const filteredInventory = inventory.filter((item) => {
    const matchesSearch = item.product_name
      .toLowerCase()
      .includes(searchTerm.toLowerCase());

    const status = getStockStatus(item);
    const matchesStatus = statusFilter === "all" || status === statusFilter;

    const matchesCategory =
      categoryFilter === "all" || item.category === categoryFilter;

    return matchesSearch && matchesStatus && matchesCategory;
  });

  // Get unique categories for filter
  const categories = Array.from(
    new Set(inventory.map((item) => item.category))
  ).sort();

  // Calculate total stock value (using selling price)
  const totalStockValue = filteredInventory.reduce(
    (sum, item) => sum + item.current_stock * item.selling_price,
    0
  );

  // Calculate supplier-wise stock value (using selling price)
  const supplierWiseStockValue = filteredInventory.reduce((acc, item) => {
    const supplier = item.brand || "Unknown";
    if (!acc[supplier]) {
      acc[supplier] = 0;
    }
    acc[supplier] += item.current_stock * item.selling_price;
    return acc;
  }, {} as Record<string, number>);

  // Get status badge variant
  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "in-stock":
        return "default";
      case "low-stock":
        return "secondary";
      case "out-of-stock":
        return "destructive";
      default:
        return "default";
    }
  };

  // Format status text
  const formatStatusText = (status: string) => {
    switch (status) {
      case "in-stock":
        return "In Stock";
      case "low-stock":
        return "Low Stock";
      case "out-of-stock":
        return "Out of Stock";
      default:
        return status;
    }
  };

  // Handle manage modal open
  const handleManageClick = (item: InventoryItem) => {
    setManageForm({
      min_level: item.min_level,
      max_level: item.max_level,
    });
    setManageModal(item);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 font-medium">{error}</p>
          <Button onClick={fetchInventory} className="mt-4" variant="outline">
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Inventory Management
          </h1>
          <p className="text-slate-600 mt-1">
            Track and manage your product stock levels
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={exportToPDF}
            variant="outline"
            className="gap-2"
            disabled={exporting}
          >
            <Download className="h-4 w-4" />
            {exporting ? "Exporting..." : "PDF"}
          </Button>
          <Button
            onClick={exportToExcel}
            variant="outline"
            className="gap-2"
            disabled={exporting}
          >
            <Download className="h-4 w-4" />
            {exporting ? "Exporting..." : "Excel"}
          </Button>
          <Button onClick={fetchInventory} variant="outline" className="gap-2">
            <TrendingUp className="h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      <Card className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-600" />
              <Input
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Status</option>
            <option value="in-stock">In Stock</option>
            <option value="low-stock">Low Stock</option>
            <option value="out-of-stock">Out of Stock</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
      </Card>

      <Card>
        <div className="p-6">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>Current Stock</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Last Updated</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInventory.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      <div className="flex flex-col items-center gap-2">
                        <Package className="h-12 w-12 text-slate-500" />
                        <p className="text-slate-700">No products found</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredInventory.map((item) => {
                    const status = getStockStatus(item);
                    return (
                      <TableRow key={item.product_id}>
                        <TableCell className="font-medium text-slate-900">
                          {item.product_name}
                        </TableCell>
                        <TableCell className="text-slate-700">
                          {item.category}
                        </TableCell>
                        <TableCell className="text-slate-700">
                          {item.unit}
                        </TableCell>
                        <TableCell>
                          <span
                            className={
                              status === "out-of-stock"
                                ? "text-red-600 font-semibold"
                                : status === "low-stock"
                                ? "text-orange-600 font-semibold"
                                : "text-slate-900 font-medium"
                            }
                          >
                            {Math.floor(item.current_stock)}
                          </span>
                        </TableCell>
                        <TableCell className="text-slate-900 font-medium">
                          ৳{item.selling_price?.toLocaleString() || "N/A"}
                        </TableCell>
                        <TableCell>
                          <Badge variant={getStatusBadgeVariant(status)}>
                            {formatStatusText(status)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-slate-700">
                          {new Date(item.last_updated).toLocaleDateString(
                            "en-GB",
                            {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            }
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            className="gap-1"
                            onClick={() => handleManageClick(item)}
                          >
                            <Edit className="h-3 w-3" />
                            Manage
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </Card>

      {/* Stock Value Summary Component */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Total Stock Value Card */}
        <Card className="p-6 bg-linear-to-br from-green-50 to-emerald-50 border-green-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-700">
                Total Stock Value
              </p>
              <p className="text-3xl font-bold text-green-600 mt-2">
                ৳
                {totalStockValue.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
              <p className="text-xs text-slate-600 mt-1">
                Based on selling price
              </p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <DollarSign className="h-8 w-8 text-green-600" />
            </div>
          </div>
        </Card>

        {/* Supplier-wise Stock Value Card */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">
            Supplier-wise Stock Value
          </h3>
          <div className="border border-slate-200 rounded-lg overflow-hidden max-h-[200px] overflow-y-auto">
            <Table>
              <TableHeader className="sticky top-0 bg-slate-50">
                <TableRow>
                  <TableHead>Supplier/Brand</TableHead>
                  <TableHead className="text-right">Stock Value</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {Object.entries(supplierWiseStockValue)
                  .sort((a, b) => b[1] - a[1])
                  .map(([supplier, value]) => {
                    return (
                      <TableRow key={supplier}>
                        <TableCell className="font-medium text-slate-900">
                          {supplier}
                        </TableCell>
                        <TableCell className="text-right font-semibold text-slate-900">
                          ৳
                          {value.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                {Object.keys(supplierWiseStockValue).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center py-4">
                      <p className="text-slate-600 text-sm">
                        No data available
                      </p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>

      {/* Manage Inventory Modal */}
      {manageModal && (
        <Dialog open={!!manageModal} onOpenChange={() => setManageModal(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Manage Inventory Levels</DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label
                  htmlFor="product-name"
                  className="text-sm font-medium text-slate-900"
                >
                  Product
                </Label>
                <p className="text-sm text-slate-800 mt-1">
                  {manageModal.product_name}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label
                    htmlFor="min-level"
                    className="text-sm font-medium text-slate-900"
                  >
                    Min Level
                  </Label>
                  <Input
                    id="min-level"
                    type="number"
                    min="0"
                    value={manageForm.min_level}
                    onChange={(e) =>
                      setManageForm({
                        ...manageForm,
                        min_level: parseInt(e.target.value) || 1,
                      })
                    }
                    className="mt-1 text-slate-900 border-slate-400 focus:border-slate-600"
                  />
                </div>
                <div>
                  <Label
                    htmlFor="max-level"
                    className="text-sm font-medium text-slate-900"
                  >
                    Max Level
                  </Label>
                  <Input
                    id="max-level"
                    type="number"
                    min="0"
                    value={manageForm.max_level || ""}
                    onChange={(e) =>
                      setManageForm({
                        ...manageForm,
                        max_level: e.target.value
                          ? parseInt(e.target.value)
                          : null,
                      })
                    }
                    className="mt-1 text-slate-900 border-slate-400 focus:border-slate-600"
                    placeholder="No limit"
                  />
                </div>
              </div>

              <div className="text-sm text-slate-800">
                <p>
                  Current Stock:{" "}
                  <span className="font-medium text-slate-900">
                    {Math.floor(manageModal.current_stock)} {manageModal.unit}
                  </span>
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setManageModal(null)}
                disabled={updating}
              >
                Cancel
              </Button>
              <Button
                onClick={updateInventory}
                disabled={updating}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {updating ? "Updating..." : "Update Levels"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
