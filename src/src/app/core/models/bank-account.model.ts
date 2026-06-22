export type AccountType = 'origen' | 'destino';

export interface BankAccount {
  id: string;
  usuarioId: string;
  bancoId: string;
  numeroCuenta: string;
  nombreTitular: string;
  tipo: AccountType;
  pais: 'Bolivia' | 'Peru';
  esYape: boolean;
}
