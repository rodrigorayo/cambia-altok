import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subscription, interval, of, map, tap, timeout, catchError, forkJoin } from 'rxjs';
import { ExchangeRate, ManualRate } from '../models/rate.model';
import { environment } from '../../../environments/environment';

interface OfficialUsdPenResponse {
  conversion_rate: number;
}

interface CryptoYaBlueResponse {
  ask: number;
  totalAsk: number;
  bid: number;
  totalBid: number;
  time: number;
}

/**
 * Pure function for currency conversion.
 * Converts an amount from one currency to another using the provided rate.
 */
export function convertCurrency(
  amount: number,
  from: 'BOB' | 'PEN',
  rate: ExchangeRate
): number {
  if (amount <= 0) return 0;
  if (from === 'BOB') {
    return Math.round(amount * rate.bobToPen * 100) / 100;
  }
  return Math.round(amount * rate.penToBob * 100) / 100;
}

@Injectable({ providedIn: 'root' })
export class RateService {
  private readonly http = inject(HttpClient);
  private readonly defaultSpreadPercent = 0.02;
  private readonly spreadPercentValue = signal(this.defaultSpreadPercent);

  private currentRate = signal<ExchangeRate | null>(null);
  private cachedRate: ExchangeRate | null = null;
  private manualRateValue = signal<ManualRate | null>(null);
  private pollingSubscription: Subscription | null = null;

  readonly rate = this.currentRate.asReadonly();
  readonly manualRate = this.manualRateValue.asReadonly();
  readonly spreadPercent = this.spreadPercentValue.asReadonly();

  /**
   * Fetches official USD/PEN and parallel USD/BOB rates, then calculates:
   * base PEN->BOB = (USD/BOB paralelo) / (USD/PEN oficial)
  * spread total dinamico, configurable por cupon, split as +/- spread/2 around base.
   * Applies a 5-second timeout; on timeout or error, falls back to cached rate.
   */
  fetchRateFromApi(): Observable<ExchangeRate> {
    const officialUsdPen$ = this.http
      .get<OfficialUsdPenResponse>(environment.rateApiUrl)
      .pipe(timeout(5000));

    const parallelUsdBob$ = this.http
      .get<CryptoYaBlueResponse>(`${environment.rateBlueApiURL}/binancep2p/USDT/BOB`)
      .pipe(timeout(5000));

    return forkJoin({ official: officialUsdPen$, parallel: parallelUsdBob$ }).pipe(
      map(({ official, parallel }) => {
        const usdPenOfficial = official.conversion_rate;
        const usdBobParallel = parallel.totalAsk > 0 ? parallel.totalAsk : parallel.ask;

        if (!usdPenOfficial || usdPenOfficial <= 0 || !usdBobParallel || usdBobParallel <= 0) {
          throw new Error('Invalid exchange rate payload');
        }

        const basePenToBob = usdBobParallel / usdPenOfficial;
        const halfSpread = this.spreadPercentValue() / 2;

        // Cliente envia PEN -> recibe BOB (venta): se descuenta 1.5%
        const penToBob = this.roundTo4(basePenToBob * (1 - halfSpread));
        // Cliente envia BOB -> recibe PEN (compra): se aplica 1.5% y se invierte a PEN/BOB
        const bobToPen = this.roundTo4(1 / (basePenToBob * (1 + halfSpread)));

        const updatedAt = parallel.time
          ? new Date(parallel.time * 1000).toISOString()
          : new Date().toISOString();

        const rate: ExchangeRate = {
          bobToPen,
          penToBob,
          fuente: 'api',
          fechaActualizacion: updatedAt,
        };
        return rate;
      }),
      tap(rate => {
        this.currentRate.set(rate);
        this.cachedRate = rate;
      }),
      catchError(() => {
        // On timeout or error, fall back to cached rate
        if (this.cachedRate) {
          this.currentRate.set(this.cachedRate);
          return of(this.cachedRate);
        }
        return of(null as unknown as ExchangeRate);
      })
    );
  }

  private roundTo4(value: number): number {
    return Math.round(value * 10000) / 10000;
  }

  setCouponSpreadPercent(spreadPercent: number): void {
    if (!Number.isFinite(spreadPercent) || spreadPercent <= 0) {
      this.spreadPercentValue.set(this.defaultSpreadPercent);
      return;
    }

    this.spreadPercentValue.set(spreadPercent);
  }

  resetSpreadPercent(): void {
    this.spreadPercentValue.set(this.defaultSpreadPercent);
  }

  /**
   * Returns the effective rate based on priority:
   * 1. Manual rate (if active)
   * 2. API rate (current signal value)
   * 3. Cached rate (fallback)
   */
  getEffectiveRate(): ExchangeRate {
    // 1. Si hay tasa manual activa, usarla
    const manual = this.manualRateValue();
    if (manual?.activa) {
      return {
        bobToPen: manual.bobToPen,
        penToBob: manual.penToBob,
        fuente: 'manual',
        fechaActualizacion: manual.fechaEstablecida
      };
    }
    // 2. Si hay tasa de API disponible, usarla
    if (this.currentRate()) {
      return this.currentRate()!;
    }
    // 3. Fallback a caché
    return this.cachedRate!;
  }

  /**
   * Converts an amount using the effective rate.
   */
  convertAmount(amount: number, from: 'BOB' | 'PEN'): number {
    const rate = this.getEffectiveRate();
    return convertCurrency(amount, from, rate);
  }

  /**
   * Starts polling the API at the specified interval (default: environment.ratePollingInterval).
   * Performs an immediate fetch, then polls at the given interval.
   */
  startPolling(intervalMs: number = environment.ratePollingInterval): void {
    this.stopPolling();

    // Fetch immediately on start
    this.fetchRateFromApi().subscribe();

    // Then poll at the specified interval
    this.pollingSubscription = interval(intervalMs).subscribe(() => {
      this.fetchRateFromApi().subscribe();
    });
  }

  /**
   * Stops the polling subscription.
   */
  stopPolling(): void {
    if (this.pollingSubscription) {
      this.pollingSubscription.unsubscribe();
      this.pollingSubscription = null;
    }
  }

  /**
   * Sets a manual rate by posting to the backend API.
   * The manual rate takes priority over the API rate.
   */
  setManualRate(rate: ManualRate): Observable<void> {
    return this.http.post<void>(`${environment.apiUrl}/rates/manual`, rate).pipe(
      tap(() => {
        this.manualRateValue.set(rate);
      })
    );
  }

  /**
   * Clears the manual rate by posting to the backend API.
   * After clearing, the API rate or cached rate will be used.
   */
  clearManualRate(): Observable<void> {
    return this.http.post<void>(`${environment.apiUrl}/rates/manual/clear`, {}).pipe(
      tap(() => {
        this.manualRateValue.set(null);
      })
    );
  }
}
