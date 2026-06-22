import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AccountType, BankAccount } from '../models/bank-account.model';
import { Bank } from '../models/bank.model';
import { environment } from '../../../environments/environment';

export interface CreateAccountDto {
  usuarioId: string;
  bancoId: string;
  numeroCuenta: string;
  nombreTitular: string;
  tipo: AccountType;
  pais: 'Bolivia' | 'Peru';
  esYape: boolean;
}

@Injectable({ providedIn: 'root' })
export class BankAccountService {
  private readonly http = inject(HttpClient);
  private readonly accountsUrl = `${environment.apiUrl}/accounts`;
  private readonly banksUrl = `${environment.apiUrl}/banks`;

  /**
   * Retrieves all bank accounts for a given user.
   */
  getAccounts(userId: string): Observable<BankAccount[]> {
    const params = new HttpParams().set('userId', userId);
    return this.http.get<BankAccount[]>(this.accountsUrl, { params });
  }

  /**
   * Retrieves bank accounts for a given user filtered by account type (origen/destino).
   */
  getAccountsByType(userId: string, type: AccountType): Observable<BankAccount[]> {
    const params = new HttpParams()
      .set('userId', userId)
      .set('tipo', type);
    return this.http.get<BankAccount[]>(this.accountsUrl, { params });
  }

  /**
   * Creates a new bank account.
   */
  createAccount(data: CreateAccountDto): Observable<BankAccount> {
    return this.http.post<BankAccount>(this.accountsUrl, data);
  }

  /**
   * Updates an existing bank account by id.
   */
  updateAccount(id: string, data: Partial<BankAccount>): Observable<BankAccount> {
    return this.http.put<BankAccount>(`${this.accountsUrl}/${id}`, data);
  }

  /**
   * Deletes a bank account by id.
   */
  deleteAccount(id: string): Observable<void> {
    return this.http.delete<void>(`${this.accountsUrl}/${id}`);
  }

  /**
   * Retrieves available (active) banks filtered by country.
   */
  getAvailableBanks(pais: 'Bolivia' | 'Peru'): Observable<Bank[]> {
    const params = new HttpParams().set('pais', pais);
    return this.http.get<Bank[]>(this.banksUrl, { params });
  }
}
