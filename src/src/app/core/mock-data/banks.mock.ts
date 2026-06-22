import { Bank } from '../models/bank.model';

export const MOCK_BANKS: Bank[] = [
  // Bancos de Bolivia
  {
    id: 'bank-bo-001',
    nombre: 'BISA',
    pais: 'Bolivia',
    activo: true,
    logoUrl: 'img/banks/bo/bisa.png'
  },
  {
    id: 'bank-bo-002',
    nombre: 'BNB',
    pais: 'Bolivia',
    activo: true,
    logoUrl: 'img/banks/bo/bnb.png'
  },
  {
    id: 'bank-bo-003',
    nombre: 'Mercantil Santa Cruz',
    pais: 'Bolivia',
    activo: true,
    logoUrl: 'img/banks/bo/mercantil-santa-cruz.png'
  },
  {
    id: 'bank-bo-004',
    nombre: 'Económico',
    pais: 'Bolivia',
    activo: true,
    logoUrl: 'img/banks/bo/economico.png'
  },
  {
    id: 'bank-bo-005',
    nombre: 'Sol',
    pais: 'Bolivia',
    activo: true,
    logoUrl: 'img/banks/bo/sol.png'
  },
  // Bancos de Perú
  {
    id: 'bank-pe-001',
    nombre: 'Banco de Comercio',
    pais: 'Peru',
    activo: true,
    logoUrl: 'img/banks/pe/bancom.png'
  },
  {
    id: 'bank-pe-002',
    nombre: 'BCP',
    pais: 'Peru',
    activo: true,
    logoUrl: 'img/banks/pe/bcp.png'
  },  
  {
    id: 'bank-pe-004',
    nombre: 'Banco Pichincha',
    pais: 'Peru',
    activo: true,
    logoUrl: 'img/banks/pe/pichincha.png'
  },
  {
    id: 'bank-pe-005',
    nombre: 'BBVA',
    pais: 'Peru',
    activo: true,
    logoUrl: 'img/banks/pe/bbva.png'
  },
  {
    id: 'bank-pe-006',
    nombre: 'Citibank Perú',
    pais: 'Peru',
    activo: true,
    logoUrl: 'img/banks/pe/citibank.png'
  }
];
