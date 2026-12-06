import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Claim, ClaimStatus, Customer, Policy } from '../../core/models/insurance.models';
import { ApiService } from '../../core/services/api.service';

@Injectable({ providedIn: 'root' })
export class ClaimsService {
  constructor(private api: ApiService) {}

  list(): Observable<Claim[]> { return this.api.getClaims(); }
  get(id: string): Observable<Claim | undefined> { return this.api.getClaim(id); }
  create(input: Omit<Claim, 'id' | 'claimNumber' | 'filedDate' | 'status'>): Observable<Claim> { return this.api.createClaim(input); }
  updateStatus(id: string, status: ClaimStatus, note?: string): Observable<Claim> { return this.api.updateClaimStatus(id, status, note); }

  policies(): Observable<Policy[]> { return this.api.getPolicies(); }
  customers(): Observable<Customer[]> { return this.api.getCustomers(); }

  customerName(id: string): string { return this.api.customerName(id); }
  policyNumber(id: string): string { return this.api.policyNumber(id); }
}
