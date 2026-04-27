import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isLoggedIn()) {
    const requiredRole = route.data['role'];
    if (requiredRole && authService.getRole() !== requiredRole) {
      // Role mismatch
      router.navigate(['/']);
      return false;
    }
    return true;
  }

  // Not logged in
  router.navigate(['/']);
  return false;
};
