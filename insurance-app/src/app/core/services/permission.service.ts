import { Injectable } from '@angular/core';
import { UserRole } from '../models/insurance.models';
import { AuthService } from '../auth/auth.service';

export type Permission =
  | 'policies.create'
  | 'policies.cancel'
  | 'claims.review'
  | 'payments.refund'
  | 'customers.edit';

const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  admin: [
    'policies.create', 'policies.cancel', 'claims.review',
    'payments.refund', 'customers.edit'
  ],
  agent: ['policies.create', 'claims.review', 'customers.edit'],
  customer: []
};

@Injectable({ providedIn: 'root' })
export class PermissionService {
  constructor(private auth: AuthService) {}

  can(permission: Permission): boolean {
    const role = this.auth.user?.role;
    return !!role && ROLE_PERMISSIONS[role].includes(permission);
  }
}
