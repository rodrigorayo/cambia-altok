import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { UserRole } from '../models/user.model';

export const roleGuard = (allowedRoles: UserRole[]): CanActivateFn => {
  return (route, state) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    const userRole = authService.userRole();

    if (!userRole || !allowedRoles.includes(userRole)) {
      const redirectUrl = authService.getRedirectUrlForRole(userRole!);
      router.navigate([redirectUrl]);
      return false;
    }
    return true;
  };
};
