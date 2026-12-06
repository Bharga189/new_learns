import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Claim, Customer, Payment, Policy, PolicyStatus } from '../../core/models/insurance.models';
import { ApiService } from '../../core/services/api.service';

@Injectable({ providedIn: 'root' })
export class PoliciesService {
  constructor(private api: ApiService) {}

  list(): Observable<Policy[]> { return this.api.getPolicies(); }
  get(id: string): Observable<Policy | undefined> { return this.api.getPolicy(id); }
  create(input: Omit<Policy, 'id' | 'createdAt' | 'policyNumber'>): Observable<Policy> { return this.api.createPolicy(input); }
  update(id: string, changes: Partial<Policy>): Observable<Policy> { return this.api.updatePolicy(id, changes); }
  changeStatus(id: string, status: PolicyStatus): Observable<Policy> { return this.api.changePolicyStatus(id, status); }

  customers(): Observable<Customer[]> { return this.api.getCustomers(); }
  claims(): Observable<Claim[]> { return this.api.getClaims(); }
  payments(): Observable<Payment[]> { return this.api.getPayments(); }

  customerName(id: string): string { return this.api.customerName(id); }
}
