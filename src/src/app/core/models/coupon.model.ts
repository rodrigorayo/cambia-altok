export interface AppliedCoupon {
  code: string;
  spreadPercent: number;
  message?: string;
}

export interface ValidateCouponRequest {
  code: string;
  amount?: number;
  currencyFrom: 'BOB' | 'PEN';
  currencyTo: 'BOB' | 'PEN';
}

export interface ValidateCouponResponse {
  isValid: boolean;
  code: string;
  spreadPercent: number;
  message?: string;
}
