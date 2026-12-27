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
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Upload,
  Camera,
  Mic,
  FileSpreadsheet,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  Link,
  FilePlusCorner,
} from "lucide-react";
import { mockInboundTransactions } from "@/lib/ics/mock-data";
import { InboundTransaction } from "@/types/ics/inventory";
import { redirect } from "next/dist/server/api-utils";

export default function InboundInventory() {
  const [transactions] = useState<InboundTransaction[]>(
    mockInboundTransactions
  );
  const [selectedTransaction, setSelectedTransaction] =
    useState<InboundTransaction | null>(null);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [processingUpload, setProcessingUpload] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const handleFileUpload = (type: "photo" | "voice" | "csv") => {
    setProcessingUpload(true);
    setUploadProgress(0);
    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(() => {
            setProcessingUpload(false);
            setUploadDialogOpen(false);
            setUploadProgress(0);
          }, 500);
          return 100;
        }
        return prev + 10;
      });
    }, 300);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "confirmed":
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case "pending":
        return <Clock className="h-4 w-4 text-orange-600" />;
      case "rejected":
        return <XCircle className="h-4 w-4 text-red-600" />;
      default:
        return null;
    }
  };

  const getUploadTypeIcon = (type: string) => {
    switch (type) {
      case "photo":
        return <Camera className="h-4 w-4" />;
      case "voice":
        return <Mic className="h-4 w-4" />;
      case "csv":
        return <FileSpreadsheet className="h-4 w-4" />;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6 mt-4">
      <div className="flex items-center justify-between">
        <Button
          onClick={() => (window.location.href = "/purchase/inbound")}
          className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-white hover:bg-green-700 transition-colors shadow-sm"
        >
          <FilePlusCorner className="h-4 w-4" />
          Make a Purchase
        </Button>

        <Button onClick={() => setUploadDialogOpen(true)} className="gap-2">
          <Upload className="h-4 w-4" />
          Upload Invoice
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <Camera className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm">Photo Upload</p>
              <p className="text-xs text-gray-600">OCR Processing</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-purple-100 flex items-center justify-center">
              <Mic className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm">Voice Recording</p>
              <p className="text-xs text-slate-700">Speech-to-Text</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-green-100 flex items-center justify-center">
              <FileSpreadsheet className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm">CSV Import</p>
              <p className="text-xs text-slate-700">Bulk Upload</p>
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <div className="p-6">
          <h3 className="mb-4">Recent Inbound Transactions</h3>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice #</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Confidence</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((transaction) => (
                <TableRow key={transaction.id}>
                  <TableCell>{transaction.invoiceNumber}</TableCell>
                  <TableCell>{transaction.supplier}</TableCell>
                  <TableCell>
                    {new Date(transaction.date).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {getUploadTypeIcon(transaction.uploadType)}
                      <span className="capitalize">
                        {transaction.uploadType}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>{transaction.items.length} items</TableCell>
                  <TableCell>
                    {transaction.confidence && (
                      <div className="flex items-center gap-2">
                        <Progress
                          value={transaction.confidence}
                          className="w-16 h-2"
                        />
                        <span className="text-xs text-slate-700">
                          {transaction.confidence}%
                        </span>
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        transaction.status === "confirmed"
                          ? "default"
                          : transaction.status === "pending"
                          ? "secondary"
                          : "destructive"
                      }
                    >
                      <span className="flex items-center gap-1">
                        {getStatusIcon(transaction.status)}
                        {transaction.status}
                      </span>
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedTransaction(transaction)}
                    >
                      View Details
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload Invoice</DialogTitle>
            <DialogDescription>
              Choose a method to upload your supplier invoice. AI will
              automatically process and extract product information.
            </DialogDescription>
          </DialogHeader>

          {processingUpload ? (
            <div className="space-y-4 py-6">
              <div className="text-center">
                <p className="text-sm">Processing invoice...</p>
                <p className="text-xs text-slate-700 mt-1">
                  AI is extracting product details
                </p>
              </div>
              <Progress value={uploadProgress} className="w-full" />
              <p className="text-xs text-center text-slate-700">
                {uploadProgress}% complete
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 py-4">
              <Button
                variant="outline"
                className="h-20 gap-3"
                onClick={() => handleFileUpload("photo")}
              >
                <Camera className="h-6 w-6" />
                <div className="text-left">
                  <div>Upload Photo</div>
                  <div className="text-xs text-slate-700">
                    Take or upload invoice image
                  </div>
                </div>
              </Button>

              <Button
                variant="outline"
                className="h-20 gap-3"
                onClick={() => handleFileUpload("voice")}
              >
                <Mic className="h-6 w-6" />
                <div className="text-left">
                  <div>Voice Recording</div>
                  <div className="text-xs text-slate-700">
                    Speak invoice details
                  </div>
                </div>
              </Button>

              <Button
                variant="outline"
                className="h-20 gap-3"
                onClick={() => handleFileUpload("csv")}
              >
                <FileSpreadsheet className="h-6 w-6" />
                <div className="text-left">
                  <div>Upload CSV</div>
                  <div className="text-xs text-slate-700">
                    Bulk import from file
                  </div>
                </div>
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!selectedTransaction}
        onOpenChange={() => setSelectedTransaction(null)}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              Transaction Details: {selectedTransaction?.invoiceNumber}
            </DialogTitle>
            <DialogDescription>
              Supplier: {selectedTransaction?.supplier} | Date:{" "}
              {selectedTransaction &&
                new Date(selectedTransaction.date).toLocaleString()}
            </DialogDescription>
          </DialogHeader>

          {selectedTransaction && (
            <div className="space-y-4">
              {selectedTransaction.items.some((item) => !item.matched) && (
                <Alert className="border-orange-200 bg-orange-50">
                  <AlertCircle className="h-4 w-4 text-orange-600" />
                  <AlertDescription className="text-orange-900">
                    Some products require manual confirmation due to partial
                    matches
                  </AlertDescription>
                </Alert>
              )}

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>SKU</TableHead>
                    <TableHead>Product Name</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Unit Cost</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Match Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {selectedTransaction.items.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell>{item.sku}</TableCell>
                      <TableCell>{item.productName}</TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell>${item.unitCost.toFixed(2)}</TableCell>
                      <TableCell>
                        ${(item.quantity * item.unitCost).toFixed(2)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={item.matched ? "default" : "secondary"}>
                          {item.matched ? (
                            <span className="flex items-center gap-1">
                              <CheckCircle className="h-3 w-3" />
                              Matched
                            </span>
                          ) : (
                            <span className="flex items-center gap-1">
                              <AlertCircle className="h-3 w-3" />
                              Needs Review
                            </span>
                          )}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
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
            {selectedTransaction?.status === "pending" && (
              <>
                <Button variant="outline">Reject</Button>
                <Button>Confirm & Update Stock</Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
