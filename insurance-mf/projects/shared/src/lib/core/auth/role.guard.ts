import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, UrlTree } from '@angular/router';
import { UserRole } from '../models/insurance.models';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivate {
  constructor(private auth: AuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot): boolean | UrlTree {
    const allowed = (route.data?.['roles'] as UserRole[] | undefined) ?? [];
    if (!allowed.length || this.auth.hasRole(...allowed)) return true;
    return this.router.createUrlTree(['/dashboard']);
  }
}
