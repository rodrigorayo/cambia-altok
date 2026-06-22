import { BankAccount } from '../models/bank-account.model';

export const MOCK_ACCOUNTS: BankAccount[] = [
  // Cuentas del cliente Carlos (usr-001) - Bolivia
  {
    id: 'acc-001',
    usuarioId: 'usr-001',
    bancoId: 'bank-bo-001',
    numeroCuenta: '1234567890',
    nombreTitular: 'Carlos Alberto Mamani Quispe',
    tipo: 'origen',
    pais: 'Bolivia',
    esYape: false
  },
  {
    id: 'acc-002',
    usuarioId: 'usr-001',
    bancoId: 'bank-pe-002',
    numeroCuenta: '9876543210',
    nombreTitular: 'Carlos Alberto Mamani Quispe',
    tipo: 'destino',
    pais: 'Peru',
    esYape: false
  },
  {
    id: 'acc-003',
    usuarioId: 'usr-001',
    bancoId: 'bank-pe-002',
    numeroCuenta: '951753852',
    nombreTitular: 'Carlos Alberto Mamani Quispe',
    tipo: 'destino',
    pais: 'Peru',
    esYape: true
  },
  // Cuentas de la intermediaria María (usr-002) - Perú
  {
    id: 'acc-004',
    usuarioId: 'usr-002',
    bancoId: 'bank-pe-005',
    numeroCuenta: '5566778899',
    nombreTitular: 'María Elena Torres Vargas',
    tipo: 'origen',
    pais: 'Peru',
    esYape: false
  },
  {
    id: 'acc-005',
    usuarioId: 'usr-002',
    bancoId: 'bank-bo-003',
    numeroCuenta: '1122334455',
    nombreTitular: 'María Elena Torres Vargas',
    tipo: 'destino',
    pais: 'Bolivia',
    esYape: false
  },
  // Cuentas de la cliente Ana (usr-004) - Bolivia
  {
    id: 'acc-006',
    usuarioId: 'usr-004',
    bancoId: 'bank-bo-002',
    numeroCuenta: '6677889900',
    nombreTitular: 'Ana Lucía Condori Poma',
    tipo: 'origen',
    pais: 'Bolivia',
    esYape: false
  },
  {
    id: 'acc-007',
    usuarioId: 'usr-004',
    bancoId: 'bank-pe-003',
    numeroCuenta: '3344556677',
    nombreTitular: 'Ana Lucía Condori Poma',
    tipo: 'destino',
    pais: 'Peru',
    esYape: false
  },
  // Cuenta del intermediario Roberto (usr-005) - Perú
  {
    id: 'acc-008',
    usuarioId: 'usr-005',
    bancoId: 'bank-pe-001',
    numeroCuenta: '7788990011',
    nombreTitular: 'Roberto Chávez Mendoza',
    tipo: 'origen',
    pais: 'Peru',
    esYape: false
  },
  {
    id: 'acc-009',
    usuarioId: 'usr-005',
    bancoId: 'bank-bo-004',
    numeroCuenta: '2233445566',
    nombreTitular: 'Roberto Chávez Mendoza',
    tipo: 'destino',
    pais: 'Bolivia',
    esYape: false
  }
];
