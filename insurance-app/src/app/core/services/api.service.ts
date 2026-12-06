import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, delay, map, of, tap } from 'rxjs';
import {
  Claim, ClaimStatus, Customer, DashboardStats, Payment, PaymentStatus, Policy, PolicyStatus
} from '../models/insurance.models';
import { CLAIMS, CUSTOMERS, PAYMENTS, POLICIES } from '../../shared/utils/mock-data';

const LATENCY = 180;
const uid = (prefix: string) => `${prefix}${Math.random().toString(36).slice(2, 8)}`;
const today = () => new Date().toISOString().slice(0, 10);

/**
 * In-memory API used by every feature module. In a real system this would be
 * replaced by HttpClient calls; the public surface is intentionally identical
 * so feature modules never care where data comes from.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private customers = new BehaviorSubject<Customer[]>([...CUSTOMERS]);
  private policies = new BehaviorSubject<Policy[]>([...POLICIES]);
  private claims = new BehaviorSubject<Claim[]>([...CLAIMS]);
  private payments = new BehaviorSubject<Payment[]>([...PAYMENTS]);

  readonly customers$ = this.customers.asObservable();
  readonly policies$ = this.policies.asObservable();
  readonly claims$ = this.claims.asObservable();
  readonly payments$ = this.payments.asObservable();

  // ---------------------------------------------------------------------------
  // Customers
  // ---------------------------------------------------------------------------
  getCustomers(): Observable<Customer[]> {
    return this.customers$.pipe(delay(LATENCY));
  }

  getCustomer(id: string): Observable<Customer | undefined> {
    return this.customers$.pipe(map((rows) => rows.find((c) => c.id === id)));
  }

  createCustomer(input: Omit<Customer, 'id' | 'createdAt'>): Observable<Customer> {
    const customer: Customer = { ...input, id: uid('c'), createdAt: today() };
    return of(customer).pipe(
      delay(LATENCY),
      tap(() => this.customers.next([customer, ...this.customers.value]))
    );
  }

  updateCustomer(id: string, changes: Partial<Customer>): Observable<Customer> {
    const updated = this.customers.value.map((c) => (c.id === id ? { ...c, ...changes } : c));
    const customer = updated.find((c) => c.id === id)!;
    return of(customer).pipe(delay(LATENCY), tap(() => this.customers.next(updated)));
  }

  // ---------------------------------------------------------------------------
  // Policies
  // ---------------------------------------------------------------------------
  getPolicies(): Observable<Policy[]> {
    return this.policies$.pipe(delay(LATENCY));
  }

  getPolicy(id: string): Observable<Policy | undefined> {
    return this.policies$.pipe(map((rows) => rows.find((p) => p.id === id)));
  }

  createPolicy(input: Omit<Policy, 'id' | 'createdAt' | 'policyNumber'>): Observable<Policy> {
    const policy: Policy = {
      ...input,
      id: uid('p'),
      policyNumber: `${input.type.slice(0, 4).toUpperCase()}-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: today()
    };
    return of(policy).pipe(delay(LATENCY), tap(() => this.policies.next([policy, ...this.policies.value])));
  }

  updatePolicy(id: string, changes: Partial<Policy>): Observable<Policy> {
    const updated = this.policies.value.map((p) => (p.id === id ? { ...p, ...changes } : p));
    return of(updated.find((p) => p.id === id)!).pipe(
      delay(LATENCY),
      tap(() => this.policies.next(updated))
    );
  }

  changePolicyStatus(id: string, status: PolicyStatus): Observable<Policy> {
    return this.updatePolicy(id, { status });
  }

  // ---------------------------------------------------------------------------
  // Claims
  // ---------------------------------------------------------------------------
  getClaims(): Observable<Claim[]> {
    return this.claims$.pipe(delay(LATENCY));
  }

  getClaim(id: string): Observable<Claim | undefined> {
    return this.claims$.pipe(map((rows) => rows.find((c) => c.id === id)));
  }

  createClaim(input: Omit<Claim, 'id' | 'claimNumber' | 'filedDate' | 'status'>): Observable<Claim> {
    const claim: Claim = {
      ...input,
      id: uid('cl'),
      claimNumber: `CLM-${Math.floor(1000 + Math.random() * 9000)}`,
      filedDate: today(),
      status: 'Submitted'
    };
    return of(claim).pipe(delay(LATENCY), tap(() => this.claims.next([claim, ...this.claims.value])));
  }

  updateClaimStatus(id: string, status: ClaimStatus, reviewerNote?: string): Observable<Claim> {
    const updated = this.claims.value.map((c) => (c.id === id ? { ...c, status, reviewerNote } : c));
    return of(updated.find((c) => c.id === id)!).pipe(
      delay(LATENCY),
      tap(() => this.claims.next(updated))
    );
  }

  // ---------------------------------------------------------------------------
  // Payments
  // ---------------------------------------------------------------------------
  getPayments(): Observable<Payment[]> {
    return this.payments$.pipe(delay(LATENCY));
  }

  createPayment(input: Omit<Payment, 'id' | 'reference' | 'status' | 'paidDate'>): Observable<Payment> {
    const payment: Payment = {
      ...input,
      id: uid('pay'),
      reference: `TXN-${Math.floor(10000 + Math.random() * 90000)}`,
      status: 'Paid',
      paidDate: today()
    };
    return of(payment).pipe(delay(LATENCY), tap(() => this.payments.next([payment, ...this.payments.value])));
  }

  setPaymentStatus(id: string, status: PaymentStatus): Observable<Payment> {
    const updated = this.payments.value.map((p) => (p.id === id ? { ...p, status, paidDate: status === 'Paid' ? today() : p.paidDate } : p));
    return of(updated.find((p) => p.id === id)!).pipe(
      delay(LATENCY),
      tap(() => this.payments.next(updated))
    );
  }

  // ---------------------------------------------------------------------------
  // Dashboard
  // ---------------------------------------------------------------------------
  getDashboardStats(): Observable<DashboardStats> {
    return this.policies$.pipe(
      delay(LATENCY),
      map((policies) => {
        const claims = this.claims.value;
        const customers = this.customers.value;
        const payments = this.payments.value;
        const now = new Date();
        const in45Days = new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000);
        const isOpen = (s: ClaimStatus) => ['Submitted', 'UnderReview', 'Approved'].includes(s);

        const premiumByType = (['Auto', 'Home', 'Life', 'Health', 'Travel'] as const).map((type) => ({
          type,
          total: policies.filter((p) => p.type === type && p.status === 'Active').reduce((sum, p) => sum + p.premium, 0)
        }));

        return {
          activePolicies: policies.filter((p) => p.status === 'Active').length,
          openClaims: claims.filter((c) => isOpen(c.status)).length,
          monthlyRevenue: payments.filter((p) => p.status === 'Paid').reduce((sum, p) => sum + p.amount, 0),
          totalCustomers: customers.length,
          expiringSoon: policies
            .filter((p) => p.status === 'Active' && new Date(p.endDate) <= in45Days && new Date(p.endDate) >= now)
            .sort((a, b) => a.endDate.localeCompare(b.endDate)),
          recentClaims: [...claims].sort((a, b) => b.filedDate.localeCompare(a.filedDate)).slice(0, 5),
          premiumByType
        };
      })
    );
  }

  customerName(id: string): string {
    const customer = this.customers.value.find((c) => c.id === id);
    return customer ? `${customer.firstName} ${customer.lastName}` : 'Unknown customer';
  }

  policyNumber(id: string): string {
    return this.policies.value.find((p) => p.id === id)?.policyNumber ?? '—';
  }
}
