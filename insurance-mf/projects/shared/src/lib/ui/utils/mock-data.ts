import { Claim, Customer, Payment, Policy } from '../../core/models/insurance.models';

const now = new Date();
const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (days: number) => {
  const d = new Date(now);
  d.setDate(d.getDate() + days);
  return d;
};

export const CUSTOMERS: Customer[] = [
  {
    id: 'c1', firstName: 'Aarav', lastName: 'Sharma', email: 'aarav.sharma@example.com',
    phone: '+1 415 555 0101', address: '12 Market Street, San Francisco, CA',
    dateOfBirth: '1986-04-12', status: 'Active', createdAt: iso(addDays(-420))
  },
  {
    id: 'c2', firstName: 'Maya', lastName: 'Patel', email: 'maya.patel@example.com',
    phone: '+1 415 555 0102', address: '88 Cedar Lane, Oakland, CA',
    dateOfBirth: '1992-09-03', status: 'Active', createdAt: iso(addDays(-310))
  },
  {
    id: 'c3', firstName: 'Daniel', lastName: 'Brooks', email: 'daniel.brooks@example.com',
    phone: '+1 415 555 0103', address: '5 Hillside Road, San Jose, CA',
    dateOfBirth: '1979-12-21', status: 'Active', createdAt: iso(addDays(-260))
  },
  {
    id: 'c4', firstName: 'Sofia', lastName: 'Lopez', email: 'sofia.lopez@example.com',
    phone: '+1 415 555 0104', address: '301 Bay Avenue, Berkeley, CA',
    dateOfBirth: '1995-06-18', status: 'Inactive', createdAt: iso(addDays(-180))
  },
  {
    id: 'c5', firstName: 'Ethan', lastName: 'Wong', email: 'ethan.wong@example.com',
    phone: '+1 415 555 0105', address: '77 Pine Street, San Mateo, CA',
    dateOfBirth: '1988-02-09', status: 'Active', createdAt: iso(addDays(-90))
  },
  {
    id: 'c6', firstName: 'Amara', lastName: 'Okafor', email: 'amara.okafor@example.com',
    phone: '+1 415 555 0106', address: '19 Lakeview Drive, Fremont, CA',
    dateOfBirth: '1990-11-30', status: 'Active', createdAt: iso(addDays(-45))
  }
];

export const POLICIES: Policy[] = [
  {
    id: 'p1', policyNumber: 'AUTO-2024-1001', customerId: 'c1', type: 'Auto',
    coverageAmount: 75000, premium: 142.5, startDate: iso(addDays(-300)),
    endDate: iso(addDays(65)), status: 'Active', description: 'Comprehensive auto cover with roadside assistance.',
    createdAt: iso(addDays(-300))
  },
  {
    id: 'p2', policyNumber: 'HOME-2024-2002', customerId: 'c2', type: 'Home',
    coverageAmount: 450000, premium: 210, startDate: iso(addDays(-250)),
    endDate: iso(addDays(20)), status: 'Active', description: 'Homeowners policy including contents and liability.',
    createdAt: iso(addDays(-250))
  },
  {
    id: 'p3', policyNumber: 'LIFE-2024-3003', customerId: 'c3', type: 'Life',
    coverageAmount: 1000000, premium: 89.99, startDate: iso(addDays(-200)),
    endDate: iso(addDays(530)), status: 'Active', description: 'Term life cover with critical illness rider.',
    createdAt: iso(addDays(-200))
  },
  {
    id: 'p4', policyNumber: 'HLTH-2024-4004', customerId: 'c5', type: 'Health',
    coverageAmount: 200000, premium: 320, startDate: iso(addDays(-120)),
    endDate: iso(addDays(245)), status: 'Active', description: 'Family health plan with dental and optical.',
    createdAt: iso(addDays(-120))
  },
  {
    id: 'p5', policyNumber: 'TRVL-2024-5005', customerId: 'c6', type: 'Travel',
    coverageAmount: 50000, premium: 45, startDate: iso(addDays(-30)),
    endDate: iso(addDays(30)), status: 'Pending', description: 'Single-trip international travel cover.',
    createdAt: iso(addDays(-30))
  },
  {
    id: 'p6', policyNumber: 'AUTO-2023-1006', customerId: 'c2', type: 'Auto',
    coverageAmount: 60000, premium: 128, startDate: iso(addDays(-420)),
    endDate: iso(addDays(-55)), status: 'Expired', description: 'Third-party auto cover.',
    createdAt: iso(addDays(-420))
  },
  {
    id: 'p7', policyNumber: 'HOME-2023-2007', customerId: 'c4', type: 'Home',
    coverageAmount: 380000, premium: 195, startDate: iso(addDays(-390)),
    endDate: iso(addDays(-30)), status: 'Cancelled', description: 'Home policy cancelled at customer request.',
    createdAt: iso(addDays(-390))
  },
  {
    id: 'p8', policyNumber: 'HLTH-2024-4008', customerId: 'c1', type: 'Health',
    coverageAmount: 150000, premium: 280, startDate: iso(addDays(-60)),
    endDate: iso(addDays(305)), status: 'Active', description: 'Individual health cover with telemedicine.',
    createdAt: iso(addDays(-60))
  }
];

export const CLAIMS: Claim[] = [
  {
    id: 'cl1', claimNumber: 'CLM-1001', policyId: 'p1', customerId: 'c1', amount: 3200,
    description: 'Front bumper damage after minor collision.',
    incidentDate: iso(addDays(-14)), filedDate: iso(addDays(-12)), status: 'UnderReview'
  },
  {
    id: 'cl2', claimNumber: 'CLM-1002', policyId: 'p2', customerId: 'c2', amount: 8500,
    description: 'Water damage in basement due to pipe burst.',
    incidentDate: iso(addDays(-32)), filedDate: iso(addDays(-30)), status: 'Approved',
    reviewerNote: 'Approved after inspection. Payment scheduled.'
  },
  {
    id: 'cl3', claimNumber: 'CLM-1003', policyId: 'p4', customerId: 'c5', amount: 1200,
    description: 'Emergency room visit for a fractured wrist.',
    incidentDate: iso(addDays(-8)), filedDate: iso(addDays(-7)), status: 'Submitted'
  },
  {
    id: 'cl4', claimNumber: 'CLM-1004', policyId: 'p3', customerId: 'c3', amount: 50000,
    description: 'Critical illness diagnosis claim.',
    incidentDate: iso(addDays(-60)), filedDate: iso(addDays(-58)), status: 'Paid'
  },
  {
    id: 'cl5', claimNumber: 'CLM-1005', policyId: 'p1', customerId: 'c1', amount: 700,
    description: 'Windshield chip repair.',
    incidentDate: iso(addDays(-45)), filedDate: iso(addDays(-44)), status: 'Rejected',
    reviewerNote: 'Repair invoice missing. Please resubmit with documents.'
  }
];

export const PAYMENTS: Payment[] = [
  { id: 'pay1', policyId: 'p1', customerId: 'c1', amount: 142.5, method: 'Card', status: 'Paid', dueDate: iso(addDays(-1)), paidDate: iso(addDays(-2)), reference: 'TXN-9001' },
  { id: 'pay2', policyId: 'p2', customerId: 'c2', amount: 210, method: 'BankTransfer', status: 'Paid', dueDate: iso(addDays(-5)), paidDate: iso(addDays(-5)), reference: 'TXN-9002' },
  { id: 'pay3', policyId: 'p3', customerId: 'c3', amount: 89.99, method: 'Card', status: 'Pending', dueDate: iso(addDays(7)), reference: 'TXN-9003' },
  { id: 'pay4', policyId: 'p4', customerId: 'c5', amount: 320, method: 'Wallet', status: 'Paid', dueDate: iso(addDays(-10)), paidDate: iso(addDays(-9)), reference: 'TXN-9004' },
  { id: 'pay5', policyId: 'p5', customerId: 'c6', amount: 45, method: 'Card', status: 'Failed', dueDate: iso(addDays(-2)), reference: 'TXN-9005' },
  { id: 'pay6', policyId: 'p8', customerId: 'c1', amount: 280, method: 'BankTransfer', status: 'Pending', dueDate: iso(addDays(14)), reference: 'TXN-9006' }
];
