import React, { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Supplier, RecordSupplierPaymentRequest } from "@/types/accounts";
import { Plus, DollarSign, AlertCircle } from "lucide-react";
import axios from "@/lib/axios";

interface Props {
  supplierDues: Supplier[];
  suppliers: Supplier[];
  onRefresh: () => void;
  onAccountUpdate: () => void;
}

export default function SupplierDuesTab({
  supplierDues,
  suppliers,
  onRefresh,
  onAccountUpdate,
}: Props) {
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(
    null
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [paymentData, setPaymentData] = useState<RecordSupplierPaymentRequest>({
    supplier_id: 0,
    amount: 0,
    payment_method: "cash",
    payment_date: new Date().toISOString().split("T")[0],
    reference_number: "",
    notes: "",
  });

  const handleOpenPaymentModal = (supplier: Supplier) => {
    setSelectedSupplier(supplier);
    setPaymentData({
      supplier_id: supplier.id,
      amount: 0,
      payment_method: "cash",
      payment_date: new Date().toISOString().split("T")[0],
      reference_number: "",
      notes: "",
    });
    setError(null);
    setShowPaymentModal(true);
  };

  const handleRecordPayment = async () => {
    if (!paymentData.amount || paymentData.amount <= 0) {
      setError("Please enter a valid amount");
      return;
    }

    if (!selectedSupplier) return;

    if (paymentData.amount > selectedSupplier.dues) {
      setError(
        `Amount exceeds remaining due of ৳${selectedSupplier.dues.toLocaleString()}`
      );
      return;
    }

    try {
      setSaving(true);
      setError(null);

      await axios.post("/accounts/supplier-payments", paymentData);

      alert("Payment recorded successfully!");
      setShowPaymentModal(false);
      onRefresh();
      onAccountUpdate();
    } catch (err: any) {
      console.error("Failed to record payment:", err);
      setError(err.response?.data?.message || "Failed to record payment");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-900">Supplier Dues</h2>
      </div>

      <Card className="p-6">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Supplier</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Dues Amount</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {supplierDues.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="text-center py-8 text-slate-600"
                >
                  No supplier dues found
                </TableCell>
              </TableRow>
            ) : (
              supplierDues.map((due) => (
                <TableRow key={due.id}>
                  <TableCell className="font-medium">{due.name}</TableCell>
                  <TableCell>{due.category}</TableCell>
                  <TableCell className="text-red-600 font-semibold">
                    ৳{due.dues.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      onClick={() => handleOpenPaymentModal(due)}
                      size="sm"
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      <DollarSign className="h-4 w-4 mr-1" />
                      Pay
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Payment Modal */}
      <Dialog open={showPaymentModal} onOpenChange={setShowPaymentModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Supplier Payment</DialogTitle>
          </DialogHeader>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-red-600" />
              <span className="text-red-800 text-sm">{error}</span>
            </div>
          )}

          {selectedSupplier && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
              <p className="text-sm text-slate-700">
                <strong>Supplier:</strong> {selectedSupplier.name}
              </p>
              <p className="text-sm text-slate-700">
                <strong>Remaining Due:</strong> ৳
                {selectedSupplier.dues.toLocaleString()}
              </p>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <Label>Amount to Pay *</Label>
              <Input
                type="number"
                step="0.01"
                placeholder="0.00"
                value={paymentData.amount || ""}
                onChange={(e) =>
                  setPaymentData({
                    ...paymentData,
                    amount: parseFloat(e.target.value) || 0,
                  })
                }
                className="mt-1"
              />
            </div>

            <div>
              <Label>Payment Method *</Label>
              <Select
                value={paymentData.payment_method}
                onValueChange={(value: any) =>
                  setPaymentData({ ...paymentData, payment_method: value })
                }
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="check">Check</SelectItem>
                  <SelectItem value="mobile_banking">Mobile Banking</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Payment Date *</Label>
              <Input
                type="date"
                value={paymentData.payment_date}
                onChange={(e) =>
                  setPaymentData({
                    ...paymentData,
                    payment_date: e.target.value,
                  })
                }
                className="mt-1"
              />
            </div>

            <div>
              <Label>Reference Number</Label>
              <Input
                placeholder="Transaction ID, Check #, etc."
                value={paymentData.reference_number}
                onChange={(e) =>
                  setPaymentData({
                    ...paymentData,
                    reference_number: e.target.value,
                  })
                }
                className="mt-1"
              />
            </div>

            <div>
              <Label>Notes</Label>
              <Input
                placeholder="Additional notes..."
                value={paymentData.notes}
                onChange={(e) =>
                  setPaymentData({ ...paymentData, notes: e.target.value })
                }
                className="mt-1"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowPaymentModal(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              onClick={handleRecordPayment}
              disabled={saving}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {saving ? "Recording..." : "Record Payment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
