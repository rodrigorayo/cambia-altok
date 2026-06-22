import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, filter, tap, throwError } from 'rxjs';
import { Transaction, TransactionStatus } from '../models/transaction.model';

/**
 * DTO for creating a new transaction.
 */
export interface CreateTransactionDto {
  clienteId: string;
  intermediarioId: string;
  montoOrigen: number;
  monedaOrigen: 'BOB' | 'PEN';
  montoDestino: number;
  monedaDestino: 'BOB' | 'PEN';
  tasaAplicada: number;
  cuentaOrigenId: string;
  cuentaDestinoId: string;
  qrDestinoUrl: string;
}

/**
 * Valid state transitions for the transaction state machine.
 *
 * | Current State            | Action                         | Next State              |
 * |--------------------------|--------------------------------|-------------------------|
 * | pendiente_deposito       | Cliente sube comprobante       | pendiente_verificacion  |
 * | pendiente_verificacion   | Intermediario confirma         | verificado              |
 * | pendiente_verificacion   | Intermediario deniega          | denegado                |
 * | verificado               | Intermediario sube comprobante | transferido             |
 * | transferido              | Sistema finaliza               | finalizado              |
 */
const VALID_TRANSITIONS: Record<TransactionStatus, TransactionStatus[]> = {
  pendiente_deposito: ['pendiente_verificacion'],
  pendiente_verificacion: ['verificado', 'denegado'],
  verificado: ['transferido'],
  transferido: ['finalizado'],
  finalizado: [],
  denegado: [],
};

/**
 * Maps a TransactionStatus to the corresponding stepper step number.
 * Exported as a standalone function for easy testing and reuse.
 *
 * | Estado                 | Paso |
 * |------------------------|------|
 * | pendiente_deposito     | 1    |
 * | pendiente_verificacion | 2    |
 * | verificado             | 3    |
 * | transferido            | 4    |
 * | finalizado             | 5    |
 * | denegado               | -1   |
 */
export function getStepForStatus(status: TransactionStatus): number {
  const statusStepMap: Record<TransactionStatus, number> = {
    pendiente_deposito: 1,
    pendiente_verificacion: 2,
    verificado: 3,
    transferido: 4,
    finalizado: 5,
    denegado: -1,
  };
  return statusStepMap[status];
}

/**
 * Validates whether a state transition is allowed according to the state machine.
 * Returns true if the transition from `currentStatus` to `nextStatus` is valid.
 */
export function isValidTransition(
  currentStatus: TransactionStatus,
  nextStatus: TransactionStatus
): boolean {
  return VALID_TRANSITIONS[currentStatus]?.includes(nextStatus) ?? false;
}

@Injectable({ providedIn: 'root' })
export class TransactionService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/api/transactions';

  /**
   * Subject that emits when a new pending transaction is added.
   * Enables optimistic updates in the intermediary dashboard
   * when both roles are simulated in the same browser session.
   */
  private newPendingTransaction$ = new BehaviorSubject<Transaction | null>(null);

  /**
   * Public observable for the IntermediaryDashboardComponent to subscribe
   * and receive immediate notifications of new transactions.
   */
  readonly onNewPendingTransaction$ = this.newPendingTransaction$.asObservable().pipe(
    filter((t): t is Transaction => t !== null)
  );

  /**
   * Creates a new transaction. The transaction starts in 'pendiente_deposito' state.
   * After creation, emits the new transaction via newPendingTransaction$.
   */
  createTransaction(data: CreateTransactionDto): Observable<Transaction> {
    return this.http.post<Transaction>(this.apiUrl, data).pipe(
      tap((transaction) => {
        this.newPendingTransaction$.next(transaction);
      })
    );
  }

  /**
   * Uploads a receipt (comprobante) for a transaction.
   * Uses FormData for file upload.
   *
   * @param transactionId - The transaction ID
   * @param file - The image file to upload
   * @param type - 'cliente' for client receipt, 'intermediario' for intermediary receipt
   */
  uploadReceipt(
    transactionId: string,
    file: File,
    type: 'cliente' | 'intermediario'
  ): Observable<Transaction> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);

    return this.http
      .post<Transaction>(`${this.apiUrl}/${transactionId}/receipt`, formData)
      .pipe(
        tap((transaction) => {
          if (type === 'cliente') {
            this.newPendingTransaction$.next(transaction);
          }
        })
      );
  }

  /**
   * Intermediary verifies (confirms) a deposit.
   * Transitions: pendiente_verificacion → verificado
   */
  verifyDeposit(transactionId: string): Observable<Transaction> {
    return this.http.post<Transaction>(
      `${this.apiUrl}/${transactionId}/verify`,
      {}
    );
  }

  /**
   * Intermediary denies a deposit.
   * Transitions: pendiente_verificacion → denegado
   * Requires a non-empty motivo string.
   */
  denyDeposit(transactionId: string, motivo: string): Observable<Transaction> {
    if (!motivo || motivo.trim().length === 0) {
      return throwError(
        () => new Error('El motivo de denegación es obligatorio')
      );
    }

    return this.http.post<Transaction>(
      `${this.apiUrl}/${transactionId}/deny`,
      { motivo: motivo.trim() }
    );
  }

  /**
   * Intermediary completes the transfer.
   * Transitions: verificado → transferido (via receipt upload) → finalizado
   */
  completeTransfer(transactionId: string): Observable<Transaction> {
    return this.http.post<Transaction>(
      `${this.apiUrl}/${transactionId}/complete`,
      {}
    );
  }

  /**
   * Gets all transactions for a specific client, ordered by creation date descending.
   */
  getClientTransactions(clienteId: string): Observable<Transaction[]> {
    return this.http.get<Transaction[]>(`${this.apiUrl}`, {
      params: { clienteId },
    });
  }

  /**
   * Gets all pending transactions (for the intermediary dashboard).
   * Returns transactions in states: pendiente_verificacion, verificado.
   */
  getPendingTransactions(): Observable<Transaction[]> {
    return this.http.get<Transaction[]>(`${this.apiUrl}/pending`);
  }

  /**
   * Gets a single transaction by its ID.
   */
  getTransactionById(id: string): Observable<Transaction> {
    return this.http.get<Transaction>(`${this.apiUrl}/${id}`);
  }

  /**
   * Maps a transaction status to the corresponding stepper step number.
   * Delegates to the standalone getStepForStatus function.
   */
  getStepForStatus(status: TransactionStatus): number {
    return getStepForStatus(status);
  }
}
