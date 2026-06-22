export interface ExchangeRate {
  bobToPen: number;
  penToBob: number;
  fuente: 'api' | 'manual';
  fechaActualizacion: string; // ISO datetime
}

export interface ManualRate {
  bobToPen: number;
  penToBob: number;
  activa: boolean;
  fechaEstablecida: string; // ISO datetime
}
