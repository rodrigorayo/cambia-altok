import { Component, OnInit, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { CardModule } from 'primeng/card';
import { InputNumber } from 'primeng/inputnumber';
import { ToggleSwitch } from 'primeng/toggleswitch';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';

import { RateService } from '../../../core/services/rate.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ManualRate } from '../../../core/models/rate.model';

@Component({
  selector: 'app-rates-management',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CardModule,
    InputNumber,
    ToggleSwitch,
    ButtonModule,
    TagModule,
  ],
  template: `
    <div class="p-4">
      <h2 class="text-2xl font-bold text-primary mb-6">Gestión de Tasas de Cambio</h2>

      <!-- Current rates comparison -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <!-- API Rate Card -->
        <p-card>
          <ng-template #header>
            <div class="flex items-center justify-between px-4 pt-4">
              <span class="font-semibold text-lg">Tasa de API</span>
              <p-tag
                [value]="apiRateActive() ? 'Activa' : 'Inactiva'"
                [severity]="apiRateActive() ? 'success' : 'secondary'"
              />
            </div>
          </ng-template>
          <div class="flex flex-col gap-3">
            @if (rateService.rate()) {
              <div class="flex justify-between items-center">
                <span class="text-gray-600">BOB → PEN:</span>
                <span class="font-bold text-lg">{{ rateService.rate()!.bobToPen | number:'1.4-4' }}</span>
              </div>
              <div class="flex justify-between items-center">
                <span class="text-gray-600">PEN → BOB:</span>
                <span class="font-bold text-lg">{{ rateService.rate()!.penToBob | number:'1.4-4' }}</span>
              </div>
              <div class="text-sm text-gray-500 mt-2">
                <i class="pi pi-clock mr-1"></i>
                Actualizada: {{ rateService.rate()!.fechaActualizacion | date:'dd/MM/yyyy HH:mm:ss' }}
              </div>
            } @else {
              <p class="text-gray-500 italic">No hay tasa de API disponible.</p>
            }
          </div>
        </p-card>

        <!-- Manual Rate Card -->
        <p-card>
          <ng-template #header>
            <div class="flex items-center justify-between px-4 pt-4">
              <span class="font-semibold text-lg">Tasa Manual</span>
              <p-tag
                [value]="manualRateActive() ? 'Activa' : 'Inactiva'"
                [severity]="manualRateActive() ? 'warn' : 'secondary'"
              />
            </div>
          </ng-template>
          <div class="flex flex-col gap-3">
            @if (rateService.manualRate()) {
              <div class="flex justify-between items-center">
                <span class="text-gray-600">BOB → PEN:</span>
                <span class="font-bold text-lg">{{ rateService.manualRate()!.bobToPen | number:'1.4-4' }}</span>
              </div>
              <div class="flex justify-between items-center">
                <span class="text-gray-600">PEN → BOB:</span>
                <span class="font-bold text-lg">{{ rateService.manualRate()!.penToBob | number:'1.4-4' }}</span>
              </div>
              <div class="text-sm text-gray-500 mt-2">
                <i class="pi pi-clock mr-1"></i>
                Establecida: {{ rateService.manualRate()!.fechaEstablecida | date:'dd/MM/yyyy HH:mm:ss' }}
              </div>
            } @else {
              <p class="text-gray-500 italic">No hay tasa manual configurada.</p>
            }
          </div>
        </p-card>
      </div>

      <!-- Effective rate indicator -->
      <div class="mb-6 p-4 rounded-lg border border-gray-200 bg-gray-50">
        <div class="flex items-center gap-2 mb-2">
          <i class="pi pi-info-circle text-primary"></i>
          <span class="font-semibold text-primary">Tasa Efectiva (en uso)</span>
        </div>
        @if (effectiveRate()) {
          <div class="flex flex-wrap gap-6">
            <div>
              <span class="text-gray-600 text-sm">BOB → PEN:</span>
              <span class="font-bold text-lg ml-2">{{ effectiveRate()!.bobToPen | number:'1.4-4' }}</span>
            </div>
            <div>
              <span class="text-gray-600 text-sm">PEN → BOB:</span>
              <span class="font-bold text-lg ml-2">{{ effectiveRate()!.penToBob | number:'1.4-4' }}</span>
            </div>
            <div>
              <span class="text-gray-600 text-sm">Fuente:</span>
              <p-tag
                class="ml-2"
                [value]="effectiveRate()!.fuente === 'manual' ? 'Manual' : 'API'"
                [severity]="effectiveRate()!.fuente === 'manual' ? 'warn' : 'success'"
                [rounded]="true"
              />
            </div>
          </div>
        } @else {
          <p class="text-gray-500 italic">No hay tasa disponible.</p>
        }
      </div>

      <!-- Manual rate form -->
      <p-card header="Configurar Tasa Manual">
        <div class="flex flex-col gap-5">
          <!-- Toggle to activate/deactivate manual rate -->
          <div class="flex items-center gap-3">
            <p-toggleswitch [(ngModel)]="manualRateEnabled" (onChange)="onToggleChange()" />
            <span class="font-medium">
              {{ manualRateEnabled ? 'Tasa manual activada' : 'Tasa manual desactivada' }}
            </span>
          </div>

          <!-- Form fields (only shown when toggle is on) -->
          @if (manualRateEnabled) {
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="flex flex-col gap-2">
                <label for="bobToPen" class="font-medium text-gray-700">
                  Tasa BOB → PEN
                </label>
                <p-inputnumber
                  inputId="bobToPen"
                  [(ngModel)]="bobToPenValue"
                  [minFractionDigits]="2"
                  [maxFractionDigits]="6"
                  [min]="0.0001"
                  mode="decimal"
                  placeholder="Ej: 0.1420"
                  class="w-full"
                />
                <small class="text-gray-500">1 BOB = X PEN</small>
              </div>

              <div class="flex flex-col gap-2">
                <label for="penToBob" class="font-medium text-gray-700">
                  Tasa PEN → BOB
                </label>
                <p-inputnumber
                  inputId="penToBob"
                  [(ngModel)]="penToBobValue"
                  [minFractionDigits]="2"
                  [maxFractionDigits]="6"
                  [min]="0.0001"
                  mode="decimal"
                  placeholder="Ej: 7.0423"
                  class="w-full"
                />
                <small class="text-gray-500">1 PEN = X BOB</small>
              </div>
            </div>

            <!-- Save button -->
            <div class="flex justify-end">
              <p-button
                label="Guardar Tasa Manual"
                icon="pi pi-save"
                (onClick)="saveManualRate()"
                [loading]="saving"
                [disabled]="!isFormValid() || saving"
              />
            </div>
          }
        </div>
      </p-card>
    </div>
  `,
})
export class RatesManagementComponent implements OnInit {
  readonly rateService = inject(RateService);
  private readonly notificationService = inject(NotificationService);

  // Form state
  manualRateEnabled = false;
  bobToPenValue: number | null = null;
  penToBobValue: number | null = null;
  saving = false;

  // Computed signals
  readonly manualRateActive = computed(() => !!this.rateService.manualRate()?.activa);
  readonly apiRateActive = computed(() => !this.manualRateActive() && !!this.rateService.rate());
  readonly effectiveRate = computed(() => {
    try {
      return this.rateService.getEffectiveRate();
    } catch {
      return null;
    }
  });

  ngOnInit(): void {
    // Initialize form from existing manual rate if present
    const manual = this.rateService.manualRate();
    if (manual) {
      this.manualRateEnabled = manual.activa;
      this.bobToPenValue = manual.bobToPen;
      this.penToBobValue = manual.penToBob;
    }
  }

  /**
   * Handle toggle change. When toggled off, clear the manual rate.
   */
  onToggleChange(): void {
    if (!this.manualRateEnabled) {
      this.clearManualRate();
    }
  }

  /**
   * Validate that both rate values are provided and positive.
   */
  isFormValid(): boolean {
    return (
      this.bobToPenValue !== null &&
      this.bobToPenValue > 0 &&
      this.penToBobValue !== null &&
      this.penToBobValue > 0
    );
  }

  /**
   * Save the manual rate via RateService.
   */
  saveManualRate(): void {
    if (!this.isFormValid()) return;

    this.saving = true;
    const manualRate: ManualRate = {
      bobToPen: this.bobToPenValue!,
      penToBob: this.penToBobValue!,
      activa: true,
      fechaEstablecida: new Date().toISOString(),
    };

    this.rateService.setManualRate(manualRate).subscribe({
      next: () => {
        this.saving = false;
        this.notificationService.success(
          'Tasa manual guardada',
          'La tasa manual ha sido configurada exitosamente.'
        );
      },
      error: () => {
        this.saving = false;
        this.notificationService.error(
          'Error',
          'No se pudo guardar la tasa manual.'
        );
      },
    });
  }

  /**
   * Clear the manual rate via RateService.
   */
  private clearManualRate(): void {
    this.saving = true;
    this.rateService.clearManualRate().subscribe({
      next: () => {
        this.saving = false;
        this.bobToPenValue = null;
        this.penToBobValue = null;
        this.notificationService.info(
          'Tasa manual desactivada',
          'Se utilizará la tasa de la API.'
        );
      },
      error: () => {
        this.saving = false;
        this.manualRateEnabled = true; // Revert toggle
        this.notificationService.error(
          'Error',
          'No se pudo desactivar la tasa manual.'
        );
      },
    });
  }
}
