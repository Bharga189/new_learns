import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Claim, Customer, Payment, Policy } from '../../core/models/insurance.models';
import { ApiService } from '../../core/services/api.service';

@Injectable({ providedIn: 'root' })
export class CustomersService {
  constructor(private api: ApiService) {}

  list(): Observable<Customer[]> { return this.api.getCustomers(); }
  get(id: string): Observable<Customer | undefined> { return this.api.getCustomer(id); }
  create(input: Omit<Customer, 'id' | 'createdAt'>): Observable<Customer> { return this.api.createCustomer(input); }
  update(id: string, changes: Partial<Customer>): Observable<Customer> { return this.api.updateCustomer(id, changes); }

  policies(): Observable<Policy[]> { return this.api.getPolicies(); }
  claims(): Observable<Claim[]> { return this.api.getClaims(); }
  payments(): Observable<Payment[]> { return this.api.getPayments(); }
}
