export interface User {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  is_active: boolean;
  mfa_enabled: boolean;
  created_at: string;
}

export interface CustomerProfile {
  user_id: number;
  dob: string;
  gender: string;
  nationality: string;
  address: string;
  city: string;
  postal_code: string;
  occupation: string;
  kyc_doc_type: string;
  kyc_doc_number: string;
  kyc_expiry: string;
  kyc_doc_filename: string;
  kyc_status: 'Not Submitted' | 'Pending Review' | 'Verified' | 'Rejected';
  kyc_rejection_reason: string;
  kyc_submitted_at: string | null;
  kyc_reviewed_at: string | null;
  updated_at: string;
}

export type AccountType = 'Savings' | 'Current' | 'Fixed Deposit' | 'Trading Cash';
export type AccountStatus = 'Active' | 'Pending Approval' | 'Frozen' | 'Suspended' | 'Closed';

export interface BankAccount {
  id: number;
  user_id: number;
  account_number: string;
  account_name: string;
  account_type: AccountType;
  currency: string;
  balance: number;
  min_balance: number;
  max_balance: number;
  daily_limit: number;
  per_tx_limit: number;
  interest_rate: number;
  tenure_months: number;
  status: AccountStatus;
  linked_services: string[];
  linked_account_id: number | null;
  created_at: string;
  owner_name?: string;
  owner_email?: string;
}

export interface AccountTransaction {
  id: number;
  account_id: number;
  user_id: number;
  tx_type: 'Deposit' | 'Withdrawal' | 'Transfer Out' | 'Transfer In' | 'Payment';
  amount: number;
  balance_after: number;
  reference: string;
  description: string;
  related_account_number: string;
  status?: 'Posted' | 'Pending';
  created_at: string;
  account_number?: string;
  account_name?: string;
  currency?: string;
}

export interface LoginEvent {
  id: number;
  user_id: number | null;
  email: string;
  status: string;
  device_label: string;
  reason: string;
  created_at: string;
}

export interface ActiveSession {
  session_id: string;
  is_current: boolean;
  device_label: string;
  created_at: string;
  expires_at: string;
}
