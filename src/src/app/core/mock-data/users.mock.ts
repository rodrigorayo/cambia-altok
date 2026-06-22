import { User } from '../models/user.model';

export const MOCK_USERS: User[] = [
  {
    id: 'usr-001',
    nombres: 'Carlos Alberto',
    apellidos: 'Mamani Quispe',
    telefono: '+59171234567',
    tipoDocumento: 'CI',
    numeroDocumento: '8901234',
    fechaNacimiento: '1990-05-15',
    email: 'carlos.mamani@email.com',
    passwordHash: '$2b$10$simulatedHashForCarlos123456789abcdef',
    rol: 'cliente',
    fechaRegistro: '2024-01-10T08:30:00.000Z'
  },
  {
    id: 'usr-002',
    nombres: 'María Elena',
    apellidos: 'Torres Vargas',
    telefono: '+51987654321',
    tipoDocumento: 'DNI',
    numeroDocumento: '45678912',
    fechaNacimiento: '1985-11-22',
    email: 'maria.torres@email.com',
    passwordHash: '$2b$10$simulatedHashForMaria987654321fedcba',
    rol: 'intermediario',
    fechaRegistro: '2023-11-05T14:20:00.000Z'
  },
  {
    id: 'usr-003',
    nombres: 'Jorge Luis',
    apellidos: 'Fernández Rojas',
    telefono: '+59172345678',
    tipoDocumento: 'CI',
    numeroDocumento: '6543210',
    fechaNacimiento: '1978-03-08',
    email: 'admin@cambiaaltok.com',
    passwordHash: '$2b$10$simulatedHashForAdmin000000000000000',
    rol: 'administrador',
    fechaRegistro: '2023-06-01T10:00:00.000Z'
  },
  {
    id: 'usr-004',
    nombres: 'Ana Lucía',
    apellidos: 'Condori Poma',
    telefono: '+59173456789',
    tipoDocumento: 'CI',
    numeroDocumento: '7654321',
    fechaNacimiento: '1995-08-30',
    email: 'ana.condori@email.com',
    passwordHash: '$2b$10$simulatedHashForAna111111111111111111',
    rol: 'cliente',
    fechaRegistro: '2024-02-20T16:45:00.000Z'
  },
  {
    id: 'usr-005',
    nombres: 'Roberto',
    apellidos: 'Chávez Mendoza',
    telefono: '+51976543210',
    tipoDocumento: 'DNI',
    numeroDocumento: '32165498',
    fechaNacimiento: '1982-12-14',
    email: 'roberto.chavez@email.com',
    passwordHash: '$2b$10$simulatedHashForRoberto22222222222222',
    rol: 'intermediario',
    fechaRegistro: '2023-12-15T09:10:00.000Z'
  }
];
