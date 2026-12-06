export type PolicyType = 'Auto' | 'Home' | 'Life' | 'Health' | 'Travel';
export type PolicyStatus = 'Active' | 'Pending' | 'Expired' | 'Cancelled';
export type ClaimStatus = 'Submitted' | 'UnderReview' | 'Approved' | 'Rejected' | 'Paid';
export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';
export type PaymentMethod = 'Card' | 'BankTransfer' | 'Cash' | 'Wallet';
export type CustomerStatus = 'Active' | 'Inactive';
export type UserRole = 'admin' | 'agent' | 'customer';

export interface Customer {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  dateOfBirth: string;
  status: CustomerStatus;
  createdAt: string;
}

export interface Policy {
  id: string;
  policyNumber: string;
  customerId: string;
  type: PolicyType;
  coverageAmount: number;
  premium: number;
  startDate: string;
  endDate: string;
  status: PolicyStatus;
  description: string;
  createdAt: string;
}

export interface Claim {
  id: string;
  claimNumber: string;
  policyId: string;
  customerId: string;
  amount: number;
  description: string;
  incidentDate: string;
  filedDate: string;
  status: ClaimStatus;
  reviewerNote?: string;
}

export interface Payment {
  id: string;
  policyId: string;
  customerId: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  dueDate: string;
  paidDate?: string;
  reference: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  token: string;
}

export interface DashboardStats {
  activePolicies: number;
  openClaims: number;
  monthlyRevenue: number;
  totalCustomers: number;
  expiringSoon: Policy[];
  recentClaims: Claim[];
  premiumByType: { type: PolicyType; total: number }[];
}

export interface TableColumn<T = any> {
  key: keyof T | string;
  label: string;
  sortable?: boolean;
  format?: (row: T) => string;
  width?: string;
}

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}
