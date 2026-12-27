import React from "react";
import { Card } from "@/components/ui/card";
import { MyAccount } from "@/types/accounts";
import { Wallet, Building2, Phone, Mail } from "lucide-react";

interface Props {
  myAccount: MyAccount | null;
  onRefresh: () => void;
  onAccountUpdate: () => void;
}

export default function CashManagementTab({
  myAccount,
  onRefresh,
  onAccountUpdate,
}: Props) {
  if (!myAccount) {
    return <div>Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">My Account</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6 bg-linear-to-br from-blue-50 to-indigo-50 border-blue-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-900">
              Cash Balance
            </h3>
            <div className="p-3 bg-blue-100 rounded-full">
              <Wallet className="h-6 w-6 text-blue-600" />
            </div>
          </div>
          <p className="text-4xl font-bold text-blue-600">
            ৳{myAccount.current_cash_balance.toLocaleString()}
          </p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-purple-100 rounded-full">
              <Building2 className="h-6 w-6 text-purple-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Business Information
              </h3>
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <p>
              <strong>Business:</strong> {myAccount.business_name}
            </p>
            <p>
              <strong>Owner:</strong> {myAccount.owner_name}
            </p>
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">
          Contact Information
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center gap-3">
            <Phone className="h-5 w-5 text-slate-500" />
            <div>
              <p className="text-sm text-slate-600">Phone</p>
              <p className="font-medium">{myAccount.phone || "Not set"}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Mail className="h-5 w-5 text-slate-500" />
            <div>
              <p className="text-sm text-slate-600">Email</p>
              <p className="font-medium">{myAccount.email || "Not set"}</p>
            </div>
          </div>
        </div>
        {myAccount.address && (
          <div className="mt-4">
            <p className="text-sm text-slate-600">Address</p>
            <p className="font-medium">{myAccount.address}</p>
          </div>
        )}
      </Card>

      {(myAccount.bank_name || myAccount.bank_account_number) && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">
            Bank Details
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            {myAccount.bank_name && (
              <div>
                <p className="text-slate-600">Bank Name</p>
                <p className="font-medium">{myAccount.bank_name}</p>
              </div>
            )}
            {myAccount.bank_account_number && (
              <div>
                <p className="text-slate-600">Account Number</p>
                <p className="font-medium">{myAccount.bank_account_number}</p>
              </div>
            )}
            {myAccount.bank_branch && (
              <div>
                <p className="text-slate-600">Branch</p>
                <p className="font-medium">{myAccount.bank_branch}</p>
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
