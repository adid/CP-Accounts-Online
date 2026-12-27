// My Account
export interface MyAccount {
  id: number;
  owner_name: string;
  business_name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  current_cash_balance: number;
  bank_name: string | null;
  bank_account_number: string | null;
  bank_branch: string | null;
  additional_info: string | null;
  created_at: string;
  updated_at: string;
}

export interface Supplier {
  id: number;
  name: string;
  category: string;
  phone: string;
  email: string;
  address: string;
  dues: number;
  created_at: string;
  updated_at: string;
}

// Supplier Payments
export interface SupplierPayment {
  id: number;
  supplier_id: number;
  user_id: number;
  amount: number;
  payment_method: 'cash' | 'bank_transfer' | 'check' | 'mobile_banking' | 'other';
  payment_date: string;
  reference_number: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  supplier?: Supplier;
  user?: User;
}

export interface User {
  id: number;
  name: string;
  email: string;
}

// Bank Transactions
export interface BankTransaction {
  id: number;
  user_id: number;
  type: 'Debit' | 'Credit' | 'Withdraw';
  source: 'cash' | 'bank_account';
  title: string;
  amount: number;
  transaction_date: string;
  reference_number: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  user?: User;
}

// Dashboard Summary
export interface AccountsDashboard {
  cash_balance: number;
  bank_balance: number;
  total_supplier_dues: number;
  suppliers_with_dues: number;
  recent_payments: SupplierPayment[];
  recent_bank_transactions: BankTransaction[];
}

// API Request types
export interface RecordSupplierPaymentRequest {
  supplier_id: number;
  amount: number;
  payment_method: 'cash' | 'bank_transfer' | 'check' | 'mobile_banking' | 'other';
  payment_date: string;
  reference_number?: string;
  notes?: string;
}

export interface RecordBankTransactionRequest {
  type: 'Debit' | 'Credit' | 'Withdraw';
  source: 'cash' | 'bank_account';
  title: string;
  amount: number;
  transaction_date: string;
  reference_number?: string;
  notes?: string;
}

export interface UpdateMyAccountRequest {
  owner_name?: string;
  business_name?: string;
  phone?: string;
  email?: string;
  address?: string;
  bank_name?: string;
  bank_account_number?: string;
  bank_branch?: string;
  additional_info?: string;
}

export interface UpdateCashBalanceRequest {
  amount: number;
  type: 'add' | 'deduct';
}

// Transaction types for ledger
export interface Transaction {
  id: string;
  type: string;
  category: 'inbound' | 'outbound';
  date: string;
  description: string;
  amount: number;
  reference: string;
  payment_method?: string;
}

export interface TransactionsResponse {
  inbounds: {
    sales: Transaction[];
    credits: Transaction[];
    bank_withdrawals: Transaction[];
    total: number;
  };
  outbounds: {
    supplier_payments: Transaction[];
    debits: Transaction[];
    bank_deposits: Transaction[];
    total: number;
  };
  summary: {
    total_inbound: number;
    total_outbound: number;
    net_flow: number;
  };
}
