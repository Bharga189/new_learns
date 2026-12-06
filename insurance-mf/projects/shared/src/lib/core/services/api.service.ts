import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, catchError, forkJoin, map, of, switchMap, tap } from 'rxjs';
import {
  Claim, ClaimStatus, Customer, DashboardStats, Payment, PaymentStatus, Policy, PolicyStatus
} from '../models/insurance.models';
import { API_BASE_URL } from '../config/api.config';

/**
 * Gateway-backed API used by every feature module. Each method maps to a REST
 * endpoint exposed by the Spring Boot microservices through the API gateway. A
 * bearer token is attached by AuthInterceptor, so nothing here handles auth.
 *
 * Lists are also cached in memory so synchronous helpers such as
 * customerName() and policyNumber() keep working in table/column formatters.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  private customers: Customer[] = [];
  private policies: Policy[] = [];
  private claims: Claim[] = [];
  private payments: Payment[] = [];

  private readonly customersSubject = new BehaviorSubject<Customer[]>([]);
  private readonly policiesSubject = new BehaviorSubject<Policy[]>([]);
  private readonly claimsSubject = new BehaviorSubject<Claim[]>([]);
  private readonly paymentsSubject = new BehaviorSubject<Payment[]>([]);

  readonly customers$ = this.customersSubject.asObservable();
  readonly policies$ = this.policiesSubject.asObservable();
  readonly claims$ = this.claimsSubject.asObservable();
  readonly payments$ = this.paymentsSubject.asObservable();

  // ---------------------------------------------------------------------------
  // Customers
  // ---------------------------------------------------------------------------
  getCustomers(): Observable<Customer[]> {
    return this.http.get<Customer[]>(this.url('/api/customers')).pipe(
      tap((rows) => this.setCustomers(rows))
    );
  }

  getCustomer(id: string): Observable<Customer | undefined> {
    return this.http.get<Customer>(this.url(`/api/customers/${id}`)).pipe(
      tap((customer) => this.setCustomers(this.upsert(this.customers, customer))),
      catchError((error: HttpErrorResponse) => {
        if (error.status === 404) return of(undefined);
        throw error;
      })
    );
  }

  createCustomer(input: Omit<Customer, 'id' | 'createdAt'>): Observable<Customer> {
    return this.http.post<Customer>(this.url('/api/customers'), {
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      phone: input.phone,
      address: input.address,
      dateOfBirth: input.dateOfBirth,
      status: input.status
    }).pipe(
      tap((customer) => this.setCustomers(this.upsert(this.customers, customer)))
    );
  }

  updateCustomer(id: string, changes: Partial<Customer>): Observable<Customer> {
    return this.loadCustomer(id).pipe(
      switchMap((customer) => this.http.put<Customer>(this.url(`/api/customers/${id}`), {
        firstName: changes.firstName ?? customer.firstName,
        lastName: changes.lastName ?? customer.lastName,
        email: changes.email ?? customer.email,
        phone: changes.phone ?? customer.phone,
        address: changes.address ?? customer.address,
        dateOfBirth: changes.dateOfBirth ?? customer.dateOfBirth,
        status: changes.status ?? customer.status
      })),
      tap((customer) => this.setCustomers(this.upsert(this.customers, customer)))
    );
  }

  // ---------------------------------------------------------------------------
  // Policies
  // ---------------------------------------------------------------------------
  getPolicies(): Observable<Policy[]> {
    return forkJoin({
      policies: this.http.get<Policy[]>(this.url('/api/policies')),
      customers: this.http.get<Customer[]>(this.url('/api/customers'))
    }).pipe(
      tap(({ policies, customers }) => {
        this.setCustomers(customers);
        this.setPolicies(policies);
      }),
      map(({ policies }) => policies)
    );
  }

  getPolicy(id: string): Observable<Policy | undefined> {
    return forkJoin({
      policy: this.http.get<Policy>(this.url(`/api/policies/${id}`)).pipe(
        catchError((error: HttpErrorResponse) => {
          if (error.status === 404) return of(null);
          throw error;
        })
      ),
      customers: this.http.get<Customer[]>(this.url('/api/customers'))
    }).pipe(
      tap(({ customers }) => this.setCustomers(customers)),
      tap(({ policy }) => {
        if (policy) this.setPolicies(this.upsert(this.policies, policy));
      }),
      map(({ policy }) => policy ?? undefined)
    );
  }

  createPolicy(input: Omit<Policy, 'id' | 'createdAt' | 'policyNumber'>): Observable<Policy> {
    return this.http.post<Policy>(this.url('/api/policies'), {
      customerId: input.customerId,
      type: input.type,
      coverageAmount: input.coverageAmount,
      premium: input.premium,
      startDate: input.startDate,
      endDate: input.endDate,
      status: input.status,
      description: input.description
    }).pipe(
      tap((policy) => this.setPolicies(this.upsert(this.policies, policy)))
    );
  }

  updatePolicy(id: string, changes: Partial<Policy>): Observable<Policy> {
    return this.loadPolicy(id).pipe(
      switchMap((policy) => this.http.put<Policy>(this.url(`/api/policies/${id}`), {
        customerId: changes.customerId ?? policy.customerId,
        type: changes.type ?? policy.type,
        coverageAmount: changes.coverageAmount ?? policy.coverageAmount,
        premium: changes.premium ?? policy.premium,
        startDate: changes.startDate ?? policy.startDate,
        endDate: changes.endDate ?? policy.endDate,
        status: changes.status ?? policy.status,
        description: changes.description ?? policy.description
      })),
      tap((policy) => this.setPolicies(this.upsert(this.policies, policy)))
    );
  }

  changePolicyStatus(id: string, status: PolicyStatus): Observable<Policy> {
    return this.http.patch<Policy>(this.url(`/api/policies/${id}/status`), { status }).pipe(
      tap((policy) => this.setPolicies(this.upsert(this.policies, policy)))
    );
  }

  // ---------------------------------------------------------------------------
  // Claims
  // ---------------------------------------------------------------------------
  getClaims(): Observable<Claim[]> {
    return forkJoin({
      claims: this.http.get<Claim[]>(this.url('/api/claims')),
      customers: this.http.get<Customer[]>(this.url('/api/customers')),
      policies: this.http.get<Policy[]>(this.url('/api/policies'))
    }).pipe(
      tap(({ claims, customers, policies }) => {
        this.setCustomers(customers);
        this.setPolicies(policies);
        this.setClaims(claims);
      }),
      map(({ claims }) => claims)
    );
  }

  getClaim(id: string): Observable<Claim | undefined> {
    return forkJoin({
      claim: this.http.get<Claim>(this.url(`/api/claims/${id}`)).pipe(
        catchError((error: HttpErrorResponse) => {
          if (error.status === 404) return of(null);
          throw error;
        })
      ),
      customers: this.http.get<Customer[]>(this.url('/api/customers')),
      policies: this.http.get<Policy[]>(this.url('/api/policies'))
    }).pipe(
      tap(({ customers, policies }) => {
        this.setCustomers(customers);
        this.setPolicies(policies);
      }),
      tap(({ claim }) => {
        if (claim) this.setClaims(this.upsert(this.claims, claim));
      }),
      map(({ claim }) => claim ?? undefined)
    );
  }

  createClaim(input: Omit<Claim, 'id' | 'claimNumber' | 'filedDate' | 'status'>): Observable<Claim> {
    return this.http.post<Claim>(this.url('/api/claims'), {
      policyId: input.policyId,
      customerId: input.customerId,
      amount: input.amount,
      description: input.description,
      incidentDate: input.incidentDate
    }).pipe(
      tap((claim) => this.setClaims(this.upsert(this.claims, claim)))
    );
  }

  updateClaimStatus(id: string, status: ClaimStatus, reviewerNote?: string): Observable<Claim> {
    return this.http.patch<Claim>(this.url(`/api/claims/${id}/status`), { status, reviewerNote }).pipe(
      tap((claim) => this.setClaims(this.upsert(this.claims, claim)))
    );
  }

  // ---------------------------------------------------------------------------
  // Payments
  // ---------------------------------------------------------------------------
  getPayments(): Observable<Payment[]> {
    return forkJoin({
      payments: this.http.get<Payment[]>(this.url('/api/payments')),
      customers: this.http.get<Customer[]>(this.url('/api/customers')),
      policies: this.http.get<Policy[]>(this.url('/api/policies'))
    }).pipe(
      tap(({ payments, customers, policies }) => {
        this.setCustomers(customers);
        this.setPolicies(policies);
        this.setPayments(payments);
      }),
      map(({ payments }) => payments)
    );
  }

  createPayment(input: Omit<Payment, 'id' | 'reference' | 'status' | 'paidDate'>): Observable<Payment> {
    return this.http.post<Payment>(this.url('/api/payments'), {
      policyId: input.policyId,
      customerId: input.customerId,
      amount: input.amount,
      method: input.method,
      dueDate: input.dueDate
    }).pipe(
      tap((payment) => this.setPayments(this.upsert(this.payments, payment)))
    );
  }

  setPaymentStatus(id: string, status: PaymentStatus): Observable<Payment> {
    return this.http.patch<Payment>(this.url(`/api/payments/${id}/status`), { status }).pipe(
      tap((payment) => this.setPayments(this.upsert(this.payments, payment)))
    );
  }

  // ---------------------------------------------------------------------------
  // Dashboard
  // ---------------------------------------------------------------------------
  getDashboardStats(): Observable<DashboardStats> {
    return forkJoin({
      stats: this.http.get<DashboardStats>(this.url('/api/dashboard')),
      customers: this.http.get<Customer[]>(this.url('/api/customers')),
      policies: this.http.get<Policy[]>(this.url('/api/policies'))
    }).pipe(
      tap(({ customers, policies }) => {
        this.setCustomers(customers);
        this.setPolicies(policies);
      }),
      map(({ stats }) => stats)
    );
  }

  customerName(id: string): string {
    const customer = this.customers.find((c) => c.id === id);
    return customer ? `${customer.firstName} ${customer.lastName}` : 'Unknown customer';
  }

  policyNumber(id: string): string {
    return this.policies.find((p) => p.id === id)?.policyNumber ?? '—';
  }

  // ---------------------------------------------------------------------------
  // Internals
  // ---------------------------------------------------------------------------
  private url(path: string): string {
    return `${this.baseUrl}${path}`;
  }

  private loadCustomer(id: string): Observable<Customer> {
    const cached = this.customers.find((c) => c.id === id);
    if (cached) return of(cached);
    return this.http.get<Customer>(this.url(`/api/customers/${id}`)).pipe(
      tap((customer) => this.setCustomers(this.upsert(this.customers, customer)))
    );
  }

  private loadPolicy(id: string): Observable<Policy> {
    const cached = this.policies.find((p) => p.id === id);
    if (cached) return of(cached);
    return this.http.get<Policy>(this.url(`/api/policies/${id}`)).pipe(
      tap((policy) => this.setPolicies(this.upsert(this.policies, policy)))
    );
  }

  private setCustomers(rows: Customer[]): void {
    this.customers = rows;
    this.customersSubject.next(rows);
  }

  private setPolicies(rows: Policy[]): void {
    this.policies = rows;
    this.policiesSubject.next(rows);
  }

  private setClaims(rows: Claim[]): void {
    this.claims = rows;
    this.claimsSubject.next(rows);
  }

  private setPayments(rows: Payment[]): void {
    this.payments = rows;
    this.paymentsSubject.next(rows);
  }

  private upsert<T extends { id: string }>(rows: T[], row: T): T[] {
    return [row, ...rows.filter((existing) => existing.id !== row.id)];
  }
}
