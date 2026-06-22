import { Injectable, Signal, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { User, UserRole } from '../models/user.model';

export interface RegisterDto {
  nombres: string;
  apellidos: string;
  telefono: string;
  tipoDocumento: 'DNI' | 'CI';
  numeroDocumento: string;
  fechaNacimiento: string;
  email: string;
  password: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly currentUser = signal<User | null>(null);

  readonly isAuthenticated = computed(() => this.currentUser() !== null);
  readonly userRole = computed(() => this.currentUser()?.rol ?? null);

  login(email: string, password: string): Observable<User> {
    return this.http.post<User>('/api/auth/login', { email, password }).pipe(
      tap((user) => this.currentUser.set(user))
    );
  }

  register(data: RegisterDto): Observable<User> {
    return this.http.post<User>('/api/auth/register', data).pipe(
      tap((user) => this.currentUser.set(user))
    );
  }

  logout(): void {
    this.currentUser.set(null);
  }

  getCurrentUser(): Signal<User | null> {
    return this.currentUser.asReadonly();
  }

  getRedirectUrlForRole(role: UserRole): string {
    switch (role) {
      case 'cliente':
        return '/cliente';
      case 'intermediario':
        return '/intermediario';
      case 'administrador':
        return '/admin';
    }
  }
}
