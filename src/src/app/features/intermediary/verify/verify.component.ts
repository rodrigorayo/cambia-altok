import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { TextareaModule } from 'primeng/textarea';
import { ImageModule } from 'primeng/image';
import { TagModule } from 'primeng/tag';
import { CardModule } from 'primeng/card';

import { TransactionService } from '../../../core/services/transaction.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Transaction } from '../../../core/models/transaction.model';
import { FileUploadComponent, FileUploadEvent } from '../../../shared/components/file-upload/file-upload.component';

@Component({
  selector: 'app-verify',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ButtonModule,
    DialogModule,
    TextareaModule,
    ImageModule,
    TagModule,
    CardModule,
    FileUploadComponent,
  ],
  template: `
    <div class="p-4">
      <!-- Loading state -->
      <div *ngIf="loading" class="flex justify-center items-center py-12">
        <i class="pi pi-spin pi-spinner text-4xl text-primary"></i>
      </div>

      <!-- Error state -->
      <div *ngIf="errorMessage && !loading" class="text-center py-12">
        <i class="pi pi-exclamation-triangle text-4xl text-red-500 mb-4"></i>
        <p class="text-gray-600">{{ errorMessage }}</p>
        <p-button label="Volver al dashboard" icon="pi pi-arrow-left" [text]="true" (onClick)="goBack()" />
      </div>

      <!-- Transaction detail -->
      <div *ngIf="transaction && !loading">
        <!-- Header -->
        <div class="flex items-center justify-between mb-6">
          <div class="flex items-center gap-3">
            <p-button icon="pi pi-arrow-left" [rounded]="true" [text]="true" (onClick)="goBack()" />
            <h2 class="text-2xl font-bold text-primary">Verificar Transacción</h2>
          </div>
          <p-tag
            [value]="getStatusLabel(transaction.estado)"
            [severity]="getStatusSeverity(transaction.estado)"
          />
        </div>

        <!-- Transaction info card -->
        <p-card class="mb-4">
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <span class="text-sm text-gray-500">Monto Enviado</span>
              <p class="font-semibold text-lg">{{ transaction.montoOrigen | number:'1.2-2' }} {{ transaction.monedaOrigen }}</p>
            </div>
            <div>
              <span class="text-sm text-gray-500">Monto Destino</span>
              <p class="font-semibold text-lg">{{ transaction.montoDestino | number:'1.2-2' }} {{ transaction.monedaDestino }}</p>
            </div>
            <div>
              <span class="text-sm text-gray-500">Tasa Aplicada</span>
              <p class="font-semibold text-lg">{{ transaction.tasaAplicada | number:'1.4-4' }}</p>
            </div>
            <div>
              <span class="text-sm text-gray-500">Fecha</span>
              <p class="font-semibold">{{ transaction.fechaCreacion | date:'dd/MM/yyyy HH:mm' }}</p>
            </div>
          </div>
        </p-card>

        <!-- STEP 3: Verification view (pendiente_verificacion) -->
        <div *ngIf="transaction.estado === 'pendiente_verificacion'">
          <p-card header="Comprobante del Cliente" class="mb-4">
            <div class="flex flex-col items-center">
              <p *ngIf="!transaction.comprobanteClienteUrl" class="text-gray-500 italic">
                No se ha subido comprobante aún.
              </p>
              <div *ngIf="transaction.comprobanteClienteUrl" class="w-full flex justify-center">
                <p-image
                  [src]="transaction.comprobanteClienteUrl"
                  alt="Comprobante del cliente"
                  width="100%"
                  [preview]="true"
                  class="max-w-lg"
                />
              </div>
            </div>
          </p-card>

          <!-- Action buttons -->
          <div class="flex gap-3 justify-end">
            <p-button
              label="Denegar"
              icon="pi pi-times"
              severity="danger"
              [outlined]="true"
              (onClick)="showDenyDialog = true"
              [disabled]="processing"
            />
            <p-button
              label="Confirmar Depósito"
              icon="pi pi-check"
              severity="success"
              (onClick)="confirmDeposit()"
              [loading]="processing"
              [disabled]="processing"
            />
          </div>
        </div>

        <!-- STEP 4: Transfer view (verificado) -->
        <div *ngIf="transaction.estado === 'verificado'">
          <p-card header="Datos de Cuenta Destino" class="mb-4">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <span class="text-sm text-gray-500">Cuenta Destino ID</span>
                <p class="font-semibold">{{ transaction.cuentaDestinoId }}</p>
              </div>
              <div>
                <span class="text-sm text-gray-500">Monto a Transferir</span>
                <p class="font-semibold text-lg">{{ transaction.montoDestino | number:'1.2-2' }} {{ transaction.monedaDestino }}</p>
              </div>
            </div>

            <!-- QR Destino -->
            <div *ngIf="transaction.qrDestinoUrl" class="mt-4 flex flex-col items-center">
              <span class="text-sm text-gray-500 mb-2">QR Destino del Cliente</span>
              <p-image
                [src]="transaction.qrDestinoUrl"
                alt="QR Destino"
                width="250"
                [preview]="true"
              />
            </div>
          </p-card>

          <!-- Upload transfer receipt -->
          <p-card header="Subir Comprobante de Transferencia" class="mb-4">
            <p class="text-sm text-gray-600 mb-4">
              Realice la transferencia a la cuenta destino del cliente y suba el comprobante.
            </p>
            <app-file-upload
              label="Subir comprobante de transferencia"
              (fileSelected)="onTransferReceiptSelected($event)"
              (fileError)="onTransferReceiptError()"
            />
          </p-card>

          <!-- Complete transfer button -->
          <div class="flex justify-end">
            <p-button
              label="Completar Transferencia"
              icon="pi pi-send"
              severity="success"
              (onClick)="completeTransfer()"
              [loading]="processing"
              [disabled]="!transferReceiptFile || processing"
            />
          </div>
        </div>

        <!-- Already transferred or finalized -->
        <div *ngIf="transaction.estado === 'transferido' || transaction.estado === 'finalizado'">
          <p-card header="Comprobante de Transferencia" class="mb-4">
            <div *ngIf="transaction.comprobanteIntermediarioUrl" class="flex justify-center">
              <p-image
                [src]="transaction.comprobanteIntermediarioUrl"
                alt="Comprobante de transferencia"
                width="100%"
                [preview]="true"
                class="max-w-lg"
              />
            </div>
            <p *ngIf="!transaction.comprobanteIntermediarioUrl" class="text-gray-500 italic text-center">
              No hay comprobante de transferencia disponible.
            </p>
          </p-card>
        </div>

        <!-- Denied state -->
        <div *ngIf="transaction.estado === 'denegado'">
          <p-card header="Transacción Denegada" class="mb-4">
            <div class="flex items-center gap-2 text-red-600">
              <i class="pi pi-times-circle text-xl"></i>
              <span class="font-semibold">Esta transacción fue denegada</span>
            </div>
            <p *ngIf="transaction.motivoDenegacion" class="mt-3 text-gray-700">
              <span class="font-medium">Motivo:</span> {{ transaction.motivoDenegacion }}
            </p>
          </p-card>
        </div>
      </div>

      <!-- Deny dialog -->
      <p-dialog
        header="Denegar Transacción"
        [(visible)]="showDenyDialog"
        [modal]="true"
        [style]="{ width: '450px' }"
        [closable]="true"
      >
        <div class="flex flex-col gap-3">
          <p class="text-sm text-gray-600">
            Ingrese el motivo por el cual deniega esta transacción. Este campo es obligatorio.
          </p>
          <textarea
            pTextarea
            [(ngModel)]="denyReason"
            rows="4"
            placeholder="Motivo de denegación..."
            class="w-full"
            [class.ng-invalid]="denyReasonTouched && !denyReason.trim()"
          ></textarea>
          <small *ngIf="denyReasonTouched && !denyReason.trim()" class="text-red-500">
            El motivo es obligatorio.
          </small>
        </div>
        <ng-template #footer>
          <div class="flex justify-end gap-2">
            <p-button label="Cancelar" [text]="true" (onClick)="cancelDeny()" />
            <p-button
              label="Confirmar Denegación"
              severity="danger"
              icon="pi pi-times"
              (onClick)="denyDeposit()"
              [loading]="processing"
              [disabled]="!denyReason.trim() || processing"
            />
          </div>
        </ng-template>
      </p-dialog>
    </div>
  `,
})
export class VerifyComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transactionService = inject(TransactionService);
  private readonly notificationService = inject(NotificationService);

  transaction: Transaction | null = null;
  loading = true;
  processing = false;
  errorMessage: string | null = null;

  // Deny dialog state
  showDenyDialog = false;
  denyReason = '';
  denyReasonTouched = false;

  // Transfer receipt upload
  transferReceiptFile: File | null = null;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.errorMessage = 'No se proporcionó un ID de transacción.';
      this.loading = false;
      return;
    }
    this.loadTransaction(id);
  }

  /**
   * Load the transaction by ID from the service.
   */
  private loadTransaction(id: string): void {
    this.loading = true;
    this.transactionService.getTransactionById(id).subscribe({
      next: (transaction) => {
        this.transaction = transaction;
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'No se pudo cargar la transacción.';
        this.loading = false;
      },
    });
  }

  /**
   * Confirm the client's deposit. Transitions to 'verificado'.
   */
  confirmDeposit(): void {
    if (!this.transaction) return;
    this.processing = true;

    this.transactionService.verifyDeposit(this.transaction.id).subscribe({
      next: (updated) => {
        this.transaction = updated;
        this.processing = false;
        this.notificationService.success(
          'Depósito confirmado',
          'La transacción ha sido verificada exitosamente.'
        );
      },
      error: () => {
        this.processing = false;
        this.notificationService.error(
          'Error',
          'No se pudo confirmar el depósito.'
        );
      },
    });
  }

  /**
   * Deny the client's deposit. Requires a non-empty reason.
   */
  denyDeposit(): void {
    this.denyReasonTouched = true;
    if (!this.transaction || !this.denyReason?.trim()) return;
    this.processing = true;

    this.transactionService
      .denyDeposit(this.transaction.id, this.denyReason.trim())
      .subscribe({
        next: (updated) => {
          this.transaction = updated;
          this.processing = false;
          this.showDenyDialog = false;
          this.notificationService.warn(
            'Transacción denegada',
            'Se ha notificado al cliente con el motivo del rechazo.'
          );
        },
        error: () => {
          this.processing = false;
          this.notificationService.error(
            'Error',
            'No se pudo denegar la transacción.'
          );
        },
      });
  }

  /**
   * Cancel the deny dialog and reset state.
   */
  cancelDeny(): void {
    this.showDenyDialog = false;
    this.denyReason = '';
    this.denyReasonTouched = false;
  }

  /**
   * Handle transfer receipt file selection.
   */
  onTransferReceiptSelected(event: FileUploadEvent): void {
    this.transferReceiptFile = event.file;
  }

  /**
   * Handle transfer receipt file error.
   */
  onTransferReceiptError(): void {
    this.transferReceiptFile = null;
  }

  /**
   * Upload the transfer receipt and complete the transfer.
   * Transitions: verificado → transferido
   */
  completeTransfer(): void {
    if (!this.transaction || !this.transferReceiptFile) return;
    this.processing = true;

    this.transactionService
      .uploadReceipt(this.transaction.id, this.transferReceiptFile, 'intermediario')
      .subscribe({
        next: (updated) => {
          this.transaction = updated;
          this.processing = false;
          this.notificationService.success(
            'Transferencia completada',
            'El comprobante ha sido subido exitosamente.'
          );
        },
        error: () => {
          this.processing = false;
          this.notificationService.error(
            'Error',
            'No se pudo completar la transferencia.'
          );
        },
      });
  }

  /**
   * Navigate back to the intermediary dashboard.
   */
  goBack(): void {
    this.router.navigate(['/intermediario']);
  }

  /**
   * Get a human-readable label for the transaction status.
   */
  getStatusLabel(status: string): string {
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
   * Get the PrimeNG tag severity for visual differentiation.
   */
  getStatusSeverity(status: string): 'warn' | 'success' | 'info' | 'danger' | 'secondary' | undefined {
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
