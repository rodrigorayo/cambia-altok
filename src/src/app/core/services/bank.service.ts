import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Bank } from '../models/bank.model';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class BankService {
  private readonly http = inject(HttpClient);
  private readonly banksUrl = `${environment.apiUrl}/banks`;

  /**
   * Retrieves all banks, optionally filtered by country.
   * Includes inactive banks for admin management.
   */
  getAllBanks(pais?: 'Bolivia' | 'Peru'): Observable<Bank[]> {
    let params = new HttpParams().set('includeInactive', 'true');
    if (pais) {
      params = params.set('pais', pais);
    }
    return this.http.get<Bank[]>(this.banksUrl, { params });
  }

  /**
   * Creates a new bank.
   */
  createBank(data: { nombre: string; pais: 'Bolivia' | 'Peru'; logoUrl?: string }): Observable<Bank> {
    return this.http.post<Bank>(this.banksUrl, { ...data, activo: true });
  }

  /**
   * Updates an existing bank.
   */
  updateBank(id: string, data: Partial<Bank>): Observable<Bank> {
    return this.http.put<Bank>(`${this.banksUrl}/${id}`, data);
  }

  /**
   * Toggles the active status of a bank.
   */
  toggleBankStatus(id: string): Observable<Bank> {
    return this.http.patch<Bank>(`${this.banksUrl}/${id}/toggle`, {});
  }
}
