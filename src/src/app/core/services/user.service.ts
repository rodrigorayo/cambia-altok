import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { User } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);

  getUsers(): Observable<User[]> {
    return this.http.get<User[]>('/api/users');
  }

  changeUserRole(userId: string, newRole: 'cliente' | 'intermediario'): Observable<User> {
    return this.http.patch<User>(`/api/users/${userId}/role`, { rol: newRole });
  }
}
