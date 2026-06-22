import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, delay, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ValidateCouponRequest, ValidateCouponResponse } from '../models/coupon.model';

@Injectable({ providedIn: 'root' })
export class CouponService {
  private readonly http = inject(HttpClient);
  private readonly couponApiUrl = `${environment.apiUrl}/coupons`;

  validateCoupon(payload: ValidateCouponRequest): Observable<ValidateCouponResponse> {
    if (environment.useMockData) {
      return this.validateCouponMock(payload);
    }

    return this.http.post<ValidateCouponResponse>(`${this.couponApiUrl}/validate`, payload);
  }

  private validateCouponMock(payload: ValidateCouponRequest): Observable<ValidateCouponResponse> {
    const code = payload.code.trim().toUpperCase();

    const mockCoupons: Record<string, number> = {
      ALTOK3: 0.0175,
      ALTOK5: 0.0155,
      BIENVENIDA2: 0.0150,
    };

    const spreadPercent = mockCoupons[code] ?? 0;

    return of({
      isValid: spreadPercent > 0,
      code,
      spreadPercent,
      message:
        spreadPercent > 0
          ? `Cupon aplicado: spread ${this.formatPercent(spreadPercent)}.`
          : 'Cupon invalido o ya fue utilizado.',
    }).pipe(
      delay(250),
      map((result) => ({ ...result }))
    );
  }

  private formatPercent(value: number): string {
    return `${(value * 100).toFixed(2)}%`;
  }
}
