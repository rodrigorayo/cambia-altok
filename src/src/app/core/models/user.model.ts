export type UserRole = 'cliente' | 'intermediario' | 'administrador';

export interface User {
  id: string;
  nombres: string;
  apellidos: string;
  telefono: string;
  tipoDocumento: 'DNI' | 'CI';
  numeroDocumento: string;
  fechaNacimiento: string; // ISO date
  email: string;
  passwordHash: string;
  rol: UserRole;
  fechaRegistro: string; // ISO datetime
}
