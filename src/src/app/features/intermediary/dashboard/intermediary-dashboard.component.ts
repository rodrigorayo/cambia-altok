import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subscription, interval, switchMap } from 'rxjs';

import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { SelectButtonModule } from 'primeng/selectbutton';
import { FormsModule } from '@angular/forms';

import { TransactionService } from '../../../core/services/transaction.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Transaction, TransactionStatus } from '../../../core/models/transaction.model';

interface FilterOption {
  label: string;
  value: TransactionStatus | 'all';
}

@Component({
  selector: 'app-intermediary-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    TagModule,
    ButtonModule,
    SelectButtonModule,
  ],
  template: `
    <div class="p-4">
      <h2 class="text-2xl font-bold text-primary mb-4">Transacciones Pendientes</h2>

      <!-- Filter by state -->
      <div class="mb-4">
        <p-selectbutton
          [options]="filterOptions"
          [(ngModel)]="selectedFilter"
          (onChange)="applyFilter()"
          optionLabel="label"
          optionValue="value"
        />
      </div>

      <!-- Transactions table -->
      <p-table
        [value]="filteredTransactions"
        [paginator]="true"
        [rows]="10"
        [rowsPerPageOptions]="[5, 10, 20]"
        [tableStyle]="{ 'min-width': '60rem' }"
        styleClass="p-datatable-striped"
      >
        <ng-template #header>
          <tr>
            <th pSortableColumn="fechaCreacion">Fecha <p-sortIcon field="fechaCreacion" /></th>
            <th>Cliente</th>
            <th pSortableColumn="montoOrigen">Monto Enviado <p-sortIcon field="montoOrigen" /></th>
            <th>Monto Destino</th>
            <th pSortableColumn="estado">Estado <p-sortIcon field="estado" /></th>
            <th>Acciones</th>
          </tr>
        </ng-template>
        <ng-template #body let-transaction>
          <tr>
            <td>{{ transaction.fechaCreacion | date:'dd/MM/yyyy HH:mm' }}</td>
            <td>{{ transaction.clienteId }}</td>
            <td>{{ transaction.montoOrigen | number:'1.2-2' }} {{ transaction.monedaOrigen }}</td>
            <td>{{ transaction.montoDestino | number:'1.2-2' }} {{ transaction.monedaDestino }}</td>
            <td>
              <p-tag
                [value]="getStatusLabel(transaction.estado)"
                [severity]="getStatusSeverity(transaction.estado)"
              />
            </td>
            <td>
              <p-button
                label="Ver detalle"
                icon="pi pi-eye"
                [text]="true"
                size="small"
                (onClick)="goToVerify(transaction.id)"
              />
            </td>
          </tr>
        </ng-template>
        <ng-template #emptymessage>
          <tr>
            <td colspan="6" class="text-center p-4 text-gray-500">
              No hay transacciones pendientes.
            </td>
          </tr>
        </ng-template>
      </p-table>
    </div>
  `,
})
export class IntermediaryDashboardComponent implements OnInit, OnDestroy {
  private readonly transactionService = inject(TransactionService);
  private readonly notificationService = inject(NotificationService);
  private readonly router = inject(Router);

  transactions: Transaction[] = [];
  filteredTransactions: Transaction[] = [];
  selectedFilter: TransactionStatus | 'all' = 'all';

  filterOptions: FilterOption[] = [
    { label: 'Todas', value: 'all' },
    { label: 'Pendiente de verificación', value: 'pendiente_verificacion' },
    { label: 'Verificado', value: 'verificado' },
  ];

  private pollingSub: Subscription | null = null;
  private newTransactionSub: Subscription | null = null;

  /** Track known transaction IDs to detect truly new ones */
  private knownTransactionIds = new Set<string>();

  ngOnInit(): void {
    this.loadTransactions();
    this.startPolling();
    this.subscribeToNewTransactions();
  }

  ngOnDestroy(): void {
    this.pollingSub?.unsubscribe();
    this.newTransactionSub?.unsubscribe();
  }

  /**
   * Load pending transactions from the service.
   */
  private loadTransactions(): void {
    this.transactionService.getPendingTransactions().subscribe({
      next: (transactions) => {
        this.updateTransactionList(transactions, false);
      },
    });
  }

  /**
   * Start polling every 5 seconds to refresh the transaction list.
   */
  private startPolling(): void {
    this.pollingSub = interval(5000)
      .pipe(switchMap(() => this.transactionService.getPendingTransactions()))
      .subscribe({
        next: (transactions) => {
          const newOnes = transactions.filter(
            (t) => !this.knownTransactionIds.has(t.id)
          );
          if (newOnes.length > 0) {
            this.notificationService.info(
              'Nueva transacción pendiente',
              `${newOnes.length} nueva(s) transacción(es) detectada(s)`
            );
          }
          this.updateTransactionList(transactions, false);
        },
      });
  }

  /**
   * Subscribe to optimistic updates from TransactionService.
   * When a client creates a transaction in the same browser session,
   * it appears immediately without waiting for the next poll.
   */
  private subscribeToNewTransactions(): void {
    this.newTransactionSub = this.transactionService.onNewPendingTransaction$.subscribe({
      next: (transaction) => {
        if (!this.knownTransactionIds.has(transaction.id)) {
          this.transactions = [transaction, ...this.transactions];
          this.knownTransactionIds.add(transaction.id);
          this.applyFilter();
          this.notificationService.info(
            'Nueva transacción pendiente',
            `Transacción ${transaction.id} recibida`
          );
        }
      },
    });
  }

  /**
   * Update the transaction list and track known IDs.
   */
  private updateTransactionList(transactions: Transaction[], notify: boolean): void {
    if (notify) {
      const newOnes = transactions.filter(
        (t) => !this.knownTransactionIds.has(t.id)
      );
      if (newOnes.length > 0) {
        this.notificationService.info(
          'Nueva transacción pendiente',
          `${newOnes.length} nueva(s) transacción(es)`
        );
      }
    }
    this.transactions = transactions;
    this.knownTransactionIds = new Set(transactions.map((t) => t.id));
    this.applyFilter();
  }

  /**
   * Apply the selected filter to the transaction list.
   */
  applyFilter(): void {
    if (this.selectedFilter === 'all') {
      this.filteredTransactions = [...this.transactions];
    } else {
      this.filteredTransactions = this.transactions.filter(
        (t) => t.estado === this.selectedFilter
      );
    }
  }

  /**
   * Navigate to the verify page for a specific transaction.
   */
  goToVerify(transactionId: string): void {
    this.router.navigate(['/intermediario/verificar', transactionId]);
  }

  /**
   * Get a human-readable label for the transaction status.
   */
  getStatusLabel(status: TransactionStatus): string {
    const labels: Record<string, string> = {
      pendiente_verificacion: 'Pendiente de verificación',
      verificado: 'Verificado',
      pendiente_deposito: 'Pendiente de depósito',
      transferido: 'Transferido',
      finalizado: 'Finalizado',
      denegado: 'Denegado',
    };
    return labels[status] ?? status;
  }

  /**
   * Get the PrimeNG tag severity for visual differentiation by state.
   */
  getStatusSeverity(status: TransactionStatus): 'warn' | 'success' | 'info' | 'danger' | 'secondary' | 'contrast' | undefined {
    const severities: Record<string, 'warn' | 'success' | 'info' | 'danger' | 'secondary'> = {
      pendiente_verificacion: 'warn',
      verificado: 'success',
      pendiente_deposito: 'info',
      transferido: 'info',
      finalizado: 'success',
      denegado: 'danger',
    };
    return severities[status] ?? 'secondary';
  }
}
