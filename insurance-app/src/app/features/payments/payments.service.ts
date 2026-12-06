import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Customer, Payment, PaymentStatus, Policy } from '../../core/models/insurance.models';
import { ApiService } from '../../core/services/api.service';

@Injectable({ providedIn: 'root' })
export class PaymentsService {
  constructor(private api: ApiService) {}

  list(): Observable<Payment[]> { return this.api.getPayments(); }
  get(id: string): Observable<Payment | undefined> {
    return this.api.getPayments().pipe(map((payments) => payments.find((p) => p.id === id)));
  }
  create(input: Omit<Payment, 'id' | 'reference' | 'status' | 'paidDate'>): Observable<Payment> { return this.api.createPayment(input); }
  setStatus(id: string, status: PaymentStatus): Observable<Payment> { return this.api.setPaymentStatus(id, status); }

  policies(): Observable<Policy[]> { return this.api.getPolicies(); }
  customers(): Observable<Customer[]> { return this.api.getCustomers(); }
  customerName(id: string): string { return this.api.customerName(id); }
  policyNumber(id: string): string { return this.api.policyNumber(id); }
}
