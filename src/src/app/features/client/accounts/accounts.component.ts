import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { Dialog } from 'primeng/dialog';
import { Button } from 'primeng/button';
import { Select } from 'primeng/select';
import { InputText } from 'primeng/inputtext';
import { Tag } from 'primeng/tag';
import { ToggleSwitch } from 'primeng/toggleswitch';
import { ConfirmDialog } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';

import { BankAccountService, CreateAccountDto } from '../../../core/services/bank-account.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { BankAccount, AccountType } from '../../../core/models/bank-account.model';
import { Bank } from '../../../core/models/bank.model';

@Component({
  selector: 'app-accounts',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    TableModule,
    Dialog,
    Button,
    Select,
    InputText,
    Tag,
    ToggleSwitch,
    ConfirmDialog,
  ],
  providers: [ConfirmationService],
  templateUrl: './accounts.component.html',
})
export class AccountsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly bankAccountService = inject(BankAccountService);
  private readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);
  private readonly confirmationService = inject(ConfirmationService);

  readonly accounts = signal<BankAccount[]>([]);
  readonly banks = signal<Bank[]>([]);
  readonly isLoading = signal(false);
  readonly showDialog = signal(false);
  readonly isEditing = signal(false);
  readonly editingAccountId = signal<string | null>(null);

  readonly paisOptions = [
    { label: 'Bolivia', value: 'Bolivia' as const },
    { label: 'Perú', value: 'Peru' as const },
  ];

  readonly tipoOptions = [
    { label: 'Origen', value: 'origen' as const },
    { label: 'Destino', value: 'destino' as const },
  ];

  readonly accountForm: FormGroup = this.fb.group({
    pais: ['Bolivia' as 'Bolivia' | 'Peru', [Validators.required]],
    bancoId: ['', [Validators.required]],
    numeroCuenta: ['', [Validators.required, Validators.minLength(5)]],
    nombreTitular: ['', [Validators.required, Validators.minLength(3)]],
    tipo: ['origen' as AccountType, [Validators.required]],
    esYape: [false],
  });

  readonly selectedPais = signal<'Bolivia' | 'Peru'>('Bolivia');

  readonly filteredBanks = computed(() => {
    return this.banks().filter((b) => b.pais === this.selectedPais());
  });

  readonly selectedTipo = signal<AccountType>('origen');

  readonly canBeYape = computed(() => {
    return this.selectedPais() === 'Peru' && this.selectedTipo() === 'destino';
  });

  private get userId(): string {
    return this.authService.getCurrentUser()()?.id ?? '';
  }

  ngOnInit(): void {
    this.loadAccounts();
    this.loadBanks();

    // Listen for country changes to reload banks and reset bank selection
    this.accountForm.get('pais')!.valueChanges.subscribe((pais: 'Bolivia' | 'Peru') => {
      this.selectedPais.set(pais);
      this.accountForm.patchValue({ bancoId: '', esYape: false });
    });

    // Track tipo changes for Yape toggle visibility
    this.accountForm.get('tipo')!.valueChanges.subscribe((tipo: AccountType) => {
      this.selectedTipo.set(tipo);
      if (!this.canBeYape()) {
        this.accountForm.patchValue({ esYape: false });
      }
    });
  }

  loadAccounts(): void {
    this.isLoading.set(true);
    this.bankAccountService.getAccounts(this.userId).subscribe({
      next: (accounts) => {
        this.accounts.set(accounts);
        this.isLoading.set(false);
      },
      error: () => {
        this.notificationService.error('Error', 'No se pudieron cargar las cuentas bancarias.');
        this.isLoading.set(false);
      },
    });
  }

  loadBanks(): void {
    // Load banks for both countries
    this.bankAccountService.getAvailableBanks('Bolivia').subscribe({
      next: (boliviaBanks) => {
        this.bankAccountService.getAvailableBanks('Peru').subscribe({
          next: (peruBanks) => {
            this.banks.set([...boliviaBanks, ...peruBanks]);
          },
        });
      },
    });
  }

  getBankName(bancoId: string): string {
    const bank = this.banks().find((b) => b.id === bancoId);
    return bank ? bank.nombre : bancoId;
  }

  openNewDialog(): void {
    this.isEditing.set(false);
    this.editingAccountId.set(null);
    this.accountForm.reset({
      pais: 'Bolivia',
      bancoId: '',
      numeroCuenta: '',
      nombreTitular: '',
      tipo: 'origen',
      esYape: false,
    });
    this.selectedPais.set('Bolivia');
    this.showDialog.set(true);
  }

  openEditDialog(account: BankAccount): void {
    this.isEditing.set(true);
    this.editingAccountId.set(account.id);
    this.selectedPais.set(account.pais);
    this.selectedTipo.set(account.tipo);
    this.accountForm.patchValue({
      pais: account.pais,
      bancoId: account.bancoId,
      numeroCuenta: account.numeroCuenta,
      nombreTitular: account.nombreTitular,
      tipo: account.tipo,
      esYape: account.esYape,
    });
    this.showDialog.set(true);
  }

  saveAccount(): void {
    if (this.accountForm.invalid) {
      this.accountForm.markAllAsTouched();
      return;
    }

    const formValue = this.accountForm.value;

    if (this.isEditing()) {
      const id = this.editingAccountId()!;
      this.bankAccountService.updateAccount(id, {
        bancoId: formValue.bancoId,
        numeroCuenta: formValue.numeroCuenta,
        nombreTitular: formValue.nombreTitular,
        tipo: formValue.tipo,
        pais: formValue.pais,
        esYape: formValue.esYape ?? false,
      }).subscribe({
        next: () => {
          this.notificationService.success('Éxito', 'Cuenta actualizada correctamente.');
          this.showDialog.set(false);
          this.loadAccounts();
        },
        error: () => {
          this.notificationService.error('Error', 'No se pudo actualizar la cuenta.');
        },
      });
    } else {
      const dto: CreateAccountDto = {
        usuarioId: this.userId,
        bancoId: formValue.bancoId,
        numeroCuenta: formValue.numeroCuenta,
        nombreTitular: formValue.nombreTitular,
        tipo: formValue.tipo,
        pais: formValue.pais,
        esYape: formValue.esYape ?? false,
      };

      this.bankAccountService.createAccount(dto).subscribe({
        next: () => {
          this.notificationService.success('Éxito', 'Cuenta creada correctamente.');
          this.showDialog.set(false);
          this.loadAccounts();
        },
        error: () => {
          this.notificationService.error('Error', 'No se pudo crear la cuenta.');
        },
      });
    }
  }

  confirmDelete(account: BankAccount): void {
    this.confirmationService.confirm({
      message: `¿Estás seguro de eliminar la cuenta ${account.numeroCuenta} de ${this.getBankName(account.bancoId)}?`,
      header: 'Confirmar eliminación',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      accept: () => {
        this.deleteAccount(account.id);
      },
    });
  }

  private deleteAccount(id: string): void {
    this.bankAccountService.deleteAccount(id).subscribe({
      next: () => {
        this.notificationService.success('Éxito', 'Cuenta eliminada correctamente.');
        this.loadAccounts();
      },
      error: () => {
        this.notificationService.error('Error', 'No se pudo eliminar la cuenta.');
      },
    });
  }

  getTipoSeverity(tipo: AccountType): 'info' | 'success' | 'warn' | 'danger' | 'secondary' | 'contrast' {
    return tipo === 'origen' ? 'info' : 'success';
  }

  getTipoLabel(tipo: AccountType): string {
    return tipo === 'origen' ? 'Origen' : 'Destino';
  }
}
