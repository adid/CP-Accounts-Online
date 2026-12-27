"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Package,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  DollarSign,
  Activity,
} from "lucide-react";
import Link from "next/link";
import {
  mockProducts,
  mockInboundTransactions,
  mockOutboundTransactions,
} from "@/lib/ics/mock-data";

export default function DashboardOverview() {
  const totalProducts = mockProducts.length;
  const lowStockProducts = mockProducts.filter(
    (p) => p.status === "low-stock" || p.status === "out-of-stock"
  ).length;
  const totalStock = mockProducts.reduce((sum, p) => sum + p.currentStock, 0);

  const todayInbound = mockInboundTransactions.filter(
    (t) => new Date(t.date).toDateString() === new Date().toDateString()
  ).length;

  const todayOutbound = mockOutboundTransactions.filter(
    (t) => new Date(t.date).toDateString() === new Date().toDateString()
  ).length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-6 flex flex-col">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-700">Total Products</p>
              <h3 className="mt-2">{totalProducts}</h3>
            </div>
            <div className="h-12 w-12 rounded-lg bg-blue-100 flex items-center justify-center">
              <Package className="h-6 w-6 text-blue-600" />
            </div>
          </div>
          <div className="mt-4 flex-1">
            <Progress
              value={(totalStock / (totalProducts * 50)) * 100}
              className="h-2"
            />
            <p className="text-xs text-slate-700 mt-2">
              {totalStock} units in stock
            </p>
          </div>
          <Link
            href="/inventory"
            className="mt-4 block w-full text-center rounded-lg bg-blue-600 text-white px-4 py-2 text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            View Inventory
          </Link>
        </Card>

        <Card className="p-6 flex flex-col">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-700">Low Stock Alerts</p>
              <h3 className="mt-2">{lowStockProducts}</h3>
            </div>
            <div className="h-12 w-12 rounded-lg bg-orange-100 flex items-center justify-center">
              <AlertTriangle className="h-6 w-6 text-orange-600" />
            </div>
          </div>
          <div className="mt-4 flex-1 flex items-start">
            <Badge variant={lowStockProducts > 0 ? "destructive" : "secondary"}>
              {lowStockProducts > 0 ? "Action Required" : "All Good"}
            </Badge>
          </div>
          <Link
            href="/inventory"
            className="mt-4 block w-full text-center rounded-lg bg-orange-600 text-white px-4 py-2 text-sm font-medium hover:bg-orange-700 transition-colors"
          >
            View Low Stock
          </Link>
        </Card>

        <Card className="p-6 flex flex-col">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-700">Inbound Today</p>
              <h3 className="mt-2">{todayInbound}</h3>
            </div>
            <div className="h-12 w-12 rounded-lg bg-green-100 flex items-center justify-center">
              <TrendingUp className="h-6 w-6 text-green-600" />
            </div>
          </div>
          <div className="mt-4 flex-1">
            <p className="text-xs text-slate-700">Receiving operations</p>
          </div>
          <Link
            href="/purchase"
            className="mt-4 block w-full text-center rounded-lg bg-green-600 text-white px-4 py-2 text-sm font-medium hover:bg-green-700 transition-colors"
          >
            Make a Purchase
          </Link>
        </Card>

        <Card className="p-6 flex flex-col">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-700">Outbound Today</p>
              <h3 className="mt-2">{todayOutbound}</h3>
            </div>
            <div className="h-12 w-12 rounded-lg bg-purple-100 flex items-center justify-center">
              <TrendingDown className="h-6 w-6 text-purple-600" />
            </div>
          </div>
          <div className="mt-4 flex-1">
            <p className="text-xs text-slate-700">Daily sales tracking</p>
          </div>
          <Link
            href="/sales"
            className="mt-4 block w-full text-center rounded-lg bg-purple-600 text-white px-4 py-2 text-sm font-medium hover:bg-purple-700 transition-colors"
          >
            Track Sales
          </Link>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="h-5 w-5 text-gray-700" />
            <h3>Stock Status</h3>
          </div>
          <div className="space-y-4">
            {mockProducts.map((product) => (
              <div key={product.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm">{product.name}</span>
                    <Badge
                      variant={
                        product.status === "in-stock"
                          ? "default"
                          : product.status === "low-stock"
                          ? "secondary"
                          : "destructive"
                      }
                    >
                      {product.status}
                    </Badge>
                  </div>
                  <span className="text-sm text-slate-700">
                    {product.currentStock}/{product.maxStockLevel}
                  </span>
                </div>
                <Progress
                  value={(product.currentStock / product.maxStockLevel) * 100}
                  className="h-2"
                />
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <DollarSign className="h-5 w-5 text-gray-700" />
            <h3>Recent Activity</h3>
          </div>
          <div className="space-y-3">
            {mockInboundTransactions.slice(0, 3).map((transaction) => (
              <div
                key={transaction.id}
                className="flex items-start justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-green-600" />
                    <span className="text-sm">
                      Inbound: {transaction.invoiceNumber}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 mt-1">
                    {transaction.supplier}
                  </p>
                </div>
                <Badge
                  variant={
                    transaction.status === "confirmed" ? "default" : "secondary"
                  }
                >
                  {transaction.status}
                </Badge>
              </div>
            ))}
            {mockOutboundTransactions.slice(0, 2).map((transaction) => (
              <div
                key={transaction.id}
                className="flex items-start justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <TrendingDown className="h-4 w-4 text-purple-600" />
                    <span className="text-sm">
                      Outbound: {transaction.transactionId}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 mt-1">
                    {transaction.customer}
                  </p>
                </div>
                <Badge
                  variant={
                    transaction.status === "completed" ? "default" : "secondary"
                  }
                >
                  {transaction.status}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
