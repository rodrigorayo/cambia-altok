import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

// PrimeNG
import { ButtonModule } from 'primeng/button';
import { Select } from 'primeng/select';
import { InputNumber } from 'primeng/inputnumber';
import { ProgressSpinner } from 'primeng/progressspinner';
import { Message } from 'primeng/message';

// Shared components
import { StepperComponent } from '../../../shared/components/stepper/stepper.component';
import { FileUploadComponent, FileUploadEvent } from '../../../shared/components/file-upload/file-upload.component';

// Services
import { TransactionService, CreateTransactionDto } from '../../../core/services/transaction.service';
import { BankAccountService } from '../../../core/services/bank-account.service';
import { RateService } from '../../../core/services/rate.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';

// Models
import { BankAccount } from '../../../core/models/bank-account.model';
import { Transaction } from '../../../core/models/transaction.model';

@Component({
  selector: 'app-transfer',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    ButtonModule,
    Select,
    InputNumber,
    ProgressSpinner,
    Message,
    StepperComponent,
    FileUploadComponent,
  ],
  templateUrl: './transfer.component.html',
  styleUrls: ['./transfer.component.scss'],
})
export class TransferComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transactionService = inject(TransactionService);
  private readonly bankAccountService = inject(BankAccountService);
  private readonly rateService = inject(RateService);
  private readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);

  // State
  currentStep = 1;
  transaction: Transaction | null = null;
  loading = false;
  isExistingTransaction = false;

  // Step 1 data
  transferForm!: FormGroup;
  sourceAccounts: BankAccount[] = [];
  destinationAccounts: BankAccount[] = [];
  convertedAmount = 0;
  appliedRate = 0;
  qrDestinoFile: File | null = null;
  qrDestinoPreview: string | null = null;

  // Step 2 data
  comprobanteFile: File | null = null;
  comprobantePreview: string | null = null;

  private subscriptions = new Subscription();

  ngOnInit(): void {
    this.initForm();
    this.loadAccounts();

    // Check if we're loading an existing transaction
    const transactionId = this.route.snapshot.paramMap.get('id');
    if (transactionId) {
      this.isExistingTransaction = true;
      this.loadTransaction(transactionId);
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  // --- Step 1: Form initialization and account loading ---

  private initForm(): void {
    this.transferForm = this.fb.group({
      montoOrigen: [null, [Validators.required, Validators.min(1)]],
      monedaOrigen: ['BOB', Validators.required],
      cuentaOrigenId: [null, Validators.required],
      cuentaDestinoId: [null, Validators.required],
    });

    // Listen to amount and currency changes to update conversion
    this.subscriptions.add(
      this.transferForm.get('montoOrigen')!.valueChanges.subscribe(() => this.updateConversion())
    );
    this.subscriptions.add(
      this.transferForm.get('monedaOrigen')!.valueChanges.subscribe(() => this.updateConversion())
    );
  }

  private loadAccounts(): void {
    const user = this.authService.getCurrentUser()();
    if (!user) return;

    this.subscriptions.add(
      this.bankAccountService.getAccountsByType(user.id, 'origen').subscribe({
        next: (accounts) => (this.sourceAccounts = accounts),
        error: () => this.notificationService.error('Error', 'No se pudieron cargar las cuentas de origen'),
      })
    );

    this.subscriptions.add(
      this.bankAccountService.getAccountsByType(user.id, 'destino').subscribe({
        next: (accounts) => (this.destinationAccounts = accounts),
        error: () => this.notificationService.error('Error', 'No se pudieron cargar las cuentas de destino'),
      })
    );
  }

  private loadTransaction(id: string): void {
    this.loading = true;
    this.subscriptions.add(
      this.transactionService.getTransactionById(id).subscribe({
        next: (transaction) => {
          this.transaction = transaction;
          this.currentStep = this.transactionService.getStepForStatus(transaction.estado);
          this.loading = false;
        },
        error: () => {
          this.notificationService.error('Error', 'No se pudo cargar la transacción');
          this.loading = false;
          this.router.navigate(['/cliente']);
        },
      })
    );
  }

  updateConversion(): void {
    const monto = this.transferForm.get('montoOrigen')?.value;
    const moneda = this.transferForm.get('monedaOrigen')?.value as 'BOB' | 'PEN';

    if (monto && monto > 0) {
      const rate = this.rateService.getEffectiveRate();
      if (rate) {
        this.appliedRate = moneda === 'BOB' ? rate.bobToPen : rate.penToBob;
        this.convertedAmount = this.rateService.convertAmount(monto, moneda);
      }
    } else {
      this.convertedAmount = 0;
      this.appliedRate = 0;
    }
  }

  get destinationCurrency(): 'BOB' | 'PEN' {
    const monedaOrigen = this.transferForm.get('monedaOrigen')?.value;
    return monedaOrigen === 'BOB' ? 'PEN' : 'BOB';
  }

  get currencyOptions() {
    return [
      { label: 'BOB (Bolivianos)', value: 'BOB' },
      { label: 'PEN (Soles)', value: 'PEN' },
    ];
  }

  get hasNoAccounts(): boolean {
    return this.sourceAccounts.length === 0 || this.destinationAccounts.length === 0;
  }

  // --- File upload handlers ---

  onQrDestinoSelected(event: FileUploadEvent): void {
    this.qrDestinoFile = event.file;
    this.qrDestinoPreview = event.previewUrl;
  }

  onComprobanteSelected(event: FileUploadEvent): void {
    this.comprobanteFile = event.file;
    this.comprobantePreview = event.previewUrl;
  }

  // --- Step 1: Submit transfer ---

  submitTransfer(): void {
    if (this.transferForm.invalid || !this.qrDestinoFile) {
      this.notificationService.warn('Formulario incompleto', 'Complete todos los campos y suba el QR destino.');
      return;
    }

    this.loading = true;
    const user = this.authService.getCurrentUser()();
    if (!user) return;

    const formValue = this.transferForm.value;
    const monedaOrigen = formValue.monedaOrigen as 'BOB' | 'PEN';
    const monedaDestino = this.destinationCurrency;

    const dto: CreateTransactionDto = {
      clienteId: user.id,
      intermediarioId: 'intermediario-001', // Assigned by system in real scenario
      montoOrigen: formValue.montoOrigen,
      monedaOrigen,
      montoDestino: this.convertedAmount,
      monedaDestino,
      tasaAplicada: this.appliedRate,
      cuentaOrigenId: formValue.cuentaOrigenId,
      cuentaDestinoId: formValue.cuentaDestinoId,
      qrDestinoUrl: this.qrDestinoPreview || '',
    };

    this.subscriptions.add(
      this.transactionService.createTransaction(dto).subscribe({
        next: (transaction) => {
          this.transaction = transaction;
          this.currentStep = 2;
          this.loading = false;
          this.notificationService.success('Operación registrada', 'Su transferencia ha sido creada exitosamente.');
        },
        error: () => {
          this.loading = false;
          this.notificationService.error('Error', 'No se pudo crear la transferencia.');
        },
      })
    );
  }

  // --- Step 2: Upload receipt ---

  submitReceipt(): void {
    if (!this.comprobanteFile || !this.transaction) {
      this.notificationService.warn('Comprobante requerido', 'Suba el comprobante de depósito.');
      return;
    }

    this.loading = true;
    this.subscriptions.add(
      this.transactionService.uploadReceipt(this.transaction.id, this.comprobanteFile, 'cliente').subscribe({
        next: (transaction) => {
          this.transaction = transaction;
          this.currentStep = this.transactionService.getStepForStatus(transaction.estado);
          this.loading = false;
          this.notificationService.success('Comprobante enviado', 'Su comprobante ha sido enviado para verificación.');
        },
        error: () => {
          this.loading = false;
          this.notificationService.error('Error', 'No se pudo subir el comprobante.');
        },
      })
    );
  }

  // --- Step 5: Download receipt ---

  downloadReceipt(): void {
    if (!this.transaction?.comprobanteIntermediarioUrl) return;

    const link = document.createElement('a');
    link.href = this.transaction.comprobanteIntermediarioUrl;
    link.download = `comprobante-transferencia-${this.transaction.id}.png`;
    link.click();
  }

  // --- Navigation ---

  goToAccounts(): void {
    this.router.navigate(['/cliente/cuentas']);
  }

  goToDashboard(): void {
    this.router.navigate(['/cliente']);
  }
}
