export type TransactionStatus =
  | 'pendiente_deposito'
  | 'pendiente_verificacion'
  | 'verificado'
  | 'transferido'
  | 'finalizado'
  | 'denegado';

export interface Transaction {
  id: string;
  clienteId: string;
  intermediarioId: string;
  montoOrigen: number;
  monedaOrigen: 'BOB' | 'PEN';
  montoDestino: number;
  monedaDestino: 'BOB' | 'PEN';
  tasaAplicada: number;
  cuentaOrigenId: string;
  cuentaDestinoId: string;
  qrDestinoUrl: string;
  qrIntermediarioUrl: string;
  comprobanteClienteUrl: string | null;
  comprobanteIntermediarioUrl: string | null;
  estado: TransactionStatus;
  motivoDenegacion: string | null;
  fechaCreacion: string; // ISO datetime
  fechaActualizacion: string; // ISO datetime
}
