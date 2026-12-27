"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CreditCard,
  QrCode,
  MessageSquare,
  TrendingDown,
  Package,
  RotateCcw,
} from "lucide-react";
import { mockOutboundTransactions } from "@/lib/ics/mock-data";
import { OutboundTransaction } from "@/types/ics/inventory";

export default function OutboundInventory() {
  const [transactions] = useState<OutboundTransaction[]>(
    mockOutboundTransactions
  );
  const [selectedTransaction, setSelectedTransaction] =
    useState<OutboundTransaction | null>(null);
  const [qrDialogOpen, setQrDialogOpen] = useState(false);

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "pos":
        return <CreditCard className="h-4 w-4" />;
      case "qr":
        return <QrCode className="h-4 w-4" />;
      case "sms":
        return <MessageSquare className="h-4 w-4" />;
      default:
        return null;
    }
  };

  const completedTransactions = transactions.filter(
    (t) => t.status === "completed"
  );
  const pendingTransactions = transactions.filter(
    (t) => t.status === "pending"
  );
  const returnedTransactions = transactions.filter(
    (t) => t.status === "returned"
  );

  return (
    <div className="space-y-6 mt-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <CreditCard className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm">POS System</p>
              <p className="text-xs text-slate-700">Real-time integration</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-purple-100 flex items-center justify-center">
              <QrCode className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm">QR Code</p>
              <p className="text-xs text-slate-700">Scan & confirm</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-green-100 flex items-center justify-center">
              <MessageSquare className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm">SMS Confirmation</p>
              <p className="text-xs text-slate-700">Text-based tracking</p>
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <div className="p-6">
          <Tabs defaultValue="all" className="w-full">
            <TabsList>
              <TabsTrigger value="all">All Transactions</TabsTrigger>
              <TabsTrigger value="completed">
                Completed ({completedTransactions.length})
              </TabsTrigger>
              <TabsTrigger value="pending">
                Pending ({pendingTransactions.length})
              </TabsTrigger>
              <TabsTrigger value="returned">
                Returns ({returnedTransactions.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="mt-4">
              <TransactionTable
                transactions={transactions}
                getTypeIcon={getTypeIcon}
                onViewDetails={setSelectedTransaction}
              />
            </TabsContent>

            <TabsContent value="completed" className="mt-4">
              <TransactionTable
                transactions={completedTransactions}
                getTypeIcon={getTypeIcon}
                onViewDetails={setSelectedTransaction}
              />
            </TabsContent>

            <TabsContent value="pending" className="mt-4">
              <TransactionTable
                transactions={pendingTransactions}
                getTypeIcon={getTypeIcon}
                onViewDetails={setSelectedTransaction}
              />
            </TabsContent>

            <TabsContent value="returned" className="mt-4">
              <TransactionTable
                transactions={returnedTransactions}
                getTypeIcon={getTypeIcon}
                onViewDetails={setSelectedTransaction}
              />
            </TabsContent>
          </Tabs>
        </div>
      </Card>

      <Dialog open={qrDialogOpen} onOpenChange={setQrDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Generate QR Code</DialogTitle>
            <DialogDescription>
              Generate a QR code for quick product checkout. Customers can scan
              to complete purchases.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col items-center gap-4 py-6">
            <div className="h-48 w-48 bg-gray-100 rounded-lg flex items-center justify-center">
              <QrCode className="h-24 w-24 text-gray-400" />
            </div>
            <p className="text-sm text-gray-600">
              Sample QR Code for Product: ELC-001
            </p>
            <p className="text-sm text-slate-700">
              Sample QR Code for Product: ELC-001
            </p>
            <div className="flex gap-2">
              <Button variant="outline">Download</Button>
              <Button variant="outline">Print</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!selectedTransaction}
        onOpenChange={() => setSelectedTransaction(null)}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              Transaction Details: {selectedTransaction?.transactionId}
            </DialogTitle>
            <DialogDescription>
              Customer: {selectedTransaction?.customer} | Date:{" "}
              {selectedTransaction &&
                new Date(selectedTransaction.date).toLocaleString()}
            </DialogDescription>
          </DialogHeader>

          {selectedTransaction && (
            <div className="space-y-4">
              <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-2">
                  {getTypeIcon(selectedTransaction.type)}
                  <span className="text-sm">
                    Type:{" "}
                    <strong className="capitalize">
                      {selectedTransaction.type}
                    </strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  <span className="text-sm">
                    Items: <strong>{selectedTransaction.items.length}</strong>
                  </span>
                </div>
                <Badge
                  variant={
                    selectedTransaction.status === "completed"
                      ? "default"
                      : "secondary"
                  }
                >
                  {selectedTransaction.status}
                </Badge>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>SKU</TableHead>
                    <TableHead>Product Name</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Unit Price</TableHead>
                    <TableHead>Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {selectedTransaction.items.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell>{item.sku}</TableCell>
                      <TableCell>{item.productName}</TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell>${item.unitPrice.toFixed(2)}</TableCell>
                      <TableCell>${item.total.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow>
                    <TableCell colSpan={4} className="text-right">
                      Grand Total:
                    </TableCell>
                    <TableCell>
                      $
                      {selectedTransaction.items
                        .reduce((sum, item) => sum + item.total, 0)
                        .toFixed(2)}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setSelectedTransaction(null)}
            >
              Close
            </Button>
            {selectedTransaction?.status === "completed" && (
              <Button variant="outline" className="gap-2">
                <RotateCcw className="h-4 w-4" />
                Process Return
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function TransactionTable({
  transactions,
  getTypeIcon,
  onViewDetails,
}: {
  transactions: OutboundTransaction[];
  getTypeIcon: (type: string) => React.ReactNode;
  onViewDetails: (transaction: OutboundTransaction) => void;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Transaction ID</TableHead>
          <TableHead>Customer</TableHead>
          <TableHead>Date</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Items</TableHead>
          <TableHead>Total</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {transactions.length === 0 ? (
          <TableRow>
            <TableCell colSpan={8} className="text-center text-gray-500 py-8">
              No transactions found
            </TableCell>
          </TableRow>
        ) : (
          transactions.map((transaction) => (
            <TableRow key={transaction.id}>
              <TableCell>{transaction.transactionId}</TableCell>
              <TableCell>{transaction.customer}</TableCell>
              <TableCell>
                {new Date(transaction.date).toLocaleDateString()}
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  {getTypeIcon(transaction.type)}
                  <span className="capitalize">{transaction.type}</span>
                </div>
              </TableCell>
              <TableCell>{transaction.items.length} items</TableCell>
              <TableCell>
                $
                {transaction.items
                  .reduce((sum, item) => sum + item.total, 0)
                  .toFixed(2)}
              </TableCell>
              <TableCell>
                <Badge
                  variant={
                    transaction.status === "completed"
                      ? "default"
                      : transaction.status === "pending"
                      ? "secondary"
                      : "outline"
                  }
                >
                  {transaction.status}
                </Badge>
              </TableCell>
              <TableCell>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onViewDetails(transaction)}
                >
                  View Details
                </Button>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
