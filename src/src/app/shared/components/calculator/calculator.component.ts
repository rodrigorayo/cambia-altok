import { Component, computed, inject, signal, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { catchError, finalize, of } from 'rxjs';
import { RateService } from '../../../core/services/rate.service';
import { CouponService } from '../../../core/services/coupon.service';
import { AppliedCoupon } from '../../../core/models/coupon.model';

interface CurrencyOption {
  label: string;
  value: 'BOB' | 'PEN';
}

@Component({
  selector: 'app-calculator',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './calculator.component.html',
})
export class CalculatorComponent {
  readonly theme = input<'light' | 'dark'>('dark');
  readonly currencyChange = output<'BOB_TO_PEN' | 'PEN_TO_BOB'>();
  private readonly rateService = inject(RateService);
  private readonly couponService = inject(CouponService);

  readonly currencyOptions: CurrencyOption[] = [
    { label: 'BOB', value: 'BOB' },
    { label: 'PEN', value: 'PEN' },
  ];

  readonly amount = signal<number | null>(null);
  readonly selectedCurrency = signal<CurrencyOption>(this.currencyOptions[0]);
  readonly swapRotation = signal(0);
  readonly couponCode = signal('');
  readonly isApplyingCoupon = signal(false);
  readonly couponError = signal<string | null>(null);
  readonly appliedCoupon = signal<AppliedCoupon | null>(null);

  readonly effectiveRate = computed(() => {
    // Re-read the rate signal to trigger reactivity
    this.rateService.rate();
    return this.rateService.getEffectiveRate();
  });

  readonly convertedAmount = computed(() => {
    const amt = this.amount();
    if (amt === null || amt <= 0) return 0;
    const from = this.selectedCurrency().value;
    return this.rateService.convertAmount(amt, from);
  });

  readonly currentSpreadPercent = computed(() => this.rateService.spreadPercent());

  readonly targetCurrency = computed(() => {
    return this.selectedCurrency().value === 'BOB' ? 'PEN' : 'BOB';
  });

  readonly appliedRate = computed(() => {
    const rate = this.effectiveRate();
    if (!rate) return null;
    const from = this.selectedCurrency().value;
    return from === 'BOB' ? rate.bobToPen : rate.penToBob;
  });

  readonly lastUpdated = computed(() => {
    const rate = this.effectiveRate();
    if (!rate) return null;
    return rate.fechaActualizacion;
  });

  readonly rateSource = computed(() => {
    const rate = this.effectiveRate();
    if (!rate) return null;
    return rate.fuente;
  });

  onAmountChange(value: number | null): void {
    this.amount.set(value);
  }

  onCouponCodeChange(value: string): void {
    this.couponCode.set(value.toUpperCase());
    this.couponError.set(null);
  }

  onCurrencyChange(option: CurrencyOption): void {
    this.selectedCurrency.set(option);
  }

  toggleCurrency(): void {
    const current = this.selectedCurrency();
    const next = current.value === 'BOB' ? this.currencyOptions[1] : this.currencyOptions[0];
    this.selectedCurrency.set(next);
    this.currencyChange.emit(next.value === 'BOB' ? 'BOB_TO_PEN' : 'PEN_TO_BOB');
  }

  onSwapClick(): void {
    this.swapRotation.update((value) => value + 180);
    this.toggleCurrency();
  }

  applyCoupon(): void {
    const code = this.couponCode().trim().toUpperCase();
    if (!code) {
      this.couponError.set('Ingresa un cupon para aplicar.');
      return;
    }

    if (this.isApplyingCoupon()) {
      return;
    }

    this.couponError.set(null);
    this.isApplyingCoupon.set(true);

    this.couponService
      .validateCoupon({
        code,
        amount: this.amount() ?? 0,
        currencyFrom: this.selectedCurrency().value,
        currencyTo: this.targetCurrency(),
      })
      .pipe(
        catchError(() => {
          this.couponError.set('No se pudo validar el cupon en este momento.');
          return of(null);
        }),
        finalize(() => {
          this.isApplyingCoupon.set(false);
        })
      )
      .subscribe((result) => {
        if (!result) {
          return;
        }

        if (!result.isValid || result.spreadPercent <= 0) {
          this.appliedCoupon.set(null);
          this.couponError.set(result.message ?? 'Cupon invalido o ya utilizado.');
          return;
        }

        this.rateService.setCouponSpreadPercent(result.spreadPercent);
        this.rateService.fetchRateFromApi().subscribe();

        this.appliedCoupon.set({
          code: result.code,
          spreadPercent: result.spreadPercent,
          message: result.message,
        });
        this.couponCode.set(result.code);
      });
  }

  removeCoupon(): void {
    this.appliedCoupon.set(null);
    this.couponError.set(null);
    this.rateService.resetSpreadPercent();
    this.rateService.fetchRateFromApi().subscribe();
  }
}
