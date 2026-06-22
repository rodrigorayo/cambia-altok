import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { Dialog } from 'primeng/dialog';
import { Button } from 'primeng/button';
import { Select } from 'primeng/select';
import { InputText } from 'primeng/inputtext';
import { ToggleSwitch } from 'primeng/toggleswitch';
import { Tooltip } from 'primeng/tooltip';

import { BankService } from '../../../core/services/bank.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Bank } from '../../../core/models/bank.model';

@Component({
  selector: 'app-banks-management',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    TableModule,
    Dialog,
    Button,
    Select,
    InputText,
    ToggleSwitch,
    Tooltip,
  ],
  templateUrl: './banks-management.component.html',
})
export class BanksManagementComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly bankService = inject(BankService);
  private readonly notificationService = inject(NotificationService);

  readonly banks = signal<Bank[]>([]);
  readonly isLoading = signal(false);
  readonly showDialog = signal(false);
  readonly isEditing = signal(false);
  readonly editingBankId = signal<string | null>(null);
  readonly selectedPaisFilter = signal<'' | 'Bolivia' | 'Peru'>('');

  readonly paisFilterOptions = [
    { label: 'Todos', value: '' },
    { label: 'Bolivia', value: 'Bolivia' },
    { label: 'Perú', value: 'Peru' },
  ];

  readonly paisOptions = [
    { label: 'Bolivia', value: 'Bolivia' as const },
    { label: 'Perú', value: 'Peru' as const },
  ];

  readonly bankForm: FormGroup = this.fb.group({
    nombre: ['', [Validators.required, Validators.minLength(2)]],
    pais: ['Bolivia' as 'Bolivia' | 'Peru', [Validators.required]],
    logoUrl: [''],
  });

  readonly filteredBanks = computed(() => {
    const pais = this.selectedPaisFilter();
    if (!pais) {
      return this.banks();
    }
    return this.banks().filter((b) => b.pais === pais);
  });

  ngOnInit(): void {
    this.loadBanks();
  }

  loadBanks(): void {
    this.isLoading.set(true);
    this.bankService.getAllBanks().subscribe({
      next: (banks) => {
        this.banks.set(banks);
        this.isLoading.set(false);
      },
      error: () => {
        this.notificationService.error('Error', 'No se pudieron cargar los bancos.');
        this.isLoading.set(false);
      },
    });
  }

  onPaisFilterChange(value: '' | 'Bolivia' | 'Peru'): void {
    this.selectedPaisFilter.set(value);
  }

  openNewDialog(): void {
    this.isEditing.set(false);
    this.editingBankId.set(null);
    this.bankForm.reset({
      nombre: '',
      pais: 'Bolivia',
      logoUrl: '',
    });
    this.showDialog.set(true);
  }

  openEditDialog(bank: Bank): void {
    this.isEditing.set(true);
    this.editingBankId.set(bank.id);
    this.bankForm.patchValue({
      nombre: bank.nombre,
      pais: bank.pais,
      logoUrl: bank.logoUrl,
    });
    this.showDialog.set(true);
  }

  saveBank(): void {
    if (this.bankForm.invalid) {
      this.bankForm.markAllAsTouched();
      return;
    }

    const formValue = this.bankForm.value;

    if (this.isEditing()) {
      const id = this.editingBankId()!;
      this.bankService.updateBank(id, {
        nombre: formValue.nombre,
        pais: formValue.pais,
        logoUrl: formValue.logoUrl || undefined,
      }).subscribe({
        next: () => {
          this.notificationService.success('Éxito', 'Banco actualizado correctamente.');
          this.showDialog.set(false);
          this.loadBanks();
        },
        error: () => {
          this.notificationService.error('Error', 'No se pudo actualizar el banco.');
        },
      });
    } else {
      this.bankService.createBank({
        nombre: formValue.nombre,
        pais: formValue.pais,
        logoUrl: formValue.logoUrl || undefined,
      }).subscribe({
        next: () => {
          this.notificationService.success('Éxito', 'Banco creado correctamente.');
          this.showDialog.set(false);
          this.loadBanks();
        },
        error: () => {
          this.notificationService.error('Error', 'No se pudo crear el banco.');
        },
      });
    }
  }

  toggleBankStatus(bank: Bank): void {
    // Revert the UI toggle immediately (ngModel already changed it)
    // The actual toggle will happen via the service call
    bank.activo = !bank.activo;

    this.bankService.toggleBankStatus(bank.id).subscribe({
      next: (updatedBank) => {
        // Update the bank in the list with the server response
        const currentBanks = this.banks();
        const index = currentBanks.findIndex((b) => b.id === bank.id);
        if (index !== -1) {
          currentBanks[index] = updatedBank;
          this.banks.set([...currentBanks]);
        }
        const statusText = updatedBank.activo ? 'activado' : 'desactivado';
        this.notificationService.success('Éxito', `Banco ${updatedBank.nombre} ${statusText}.`);
      },
      error: () => {
        this.notificationService.error('Error', 'No se pudo cambiar el estado del banco.');
        // Revert on error - reload from server
        this.loadBanks();
      },
    });
  }
}
