import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { delay } from 'rxjs/operators';
import { of } from 'rxjs';

import { MOCK_USERS } from '../mock-data/users.mock';
import { MOCK_TRANSACTIONS } from '../mock-data/transactions.mock';
import { MOCK_BANKS } from '../mock-data/banks.mock';
import { MOCK_ACCOUNTS } from '../mock-data/accounts.mock';
import { User } from '../models/user.model';
import { Transaction } from '../models/transaction.model';
import { BankAccount } from '../models/bank-account.model';
import { Bank } from '../models/bank.model';

interface MockResponse {
  status: number;
  body: unknown;
}

// In-memory mutable stores (persist during session)
const users: User[] = [...MOCK_USERS];
const transactions: Transaction[] = [...MOCK_TRANSACTIONS];
const banks: Bank[] = [...MOCK_BANKS];
const accounts: BankAccount[] = [...MOCK_ACCOUNTS];

function getMockResponse(method: string, url: string, body: unknown): MockResponse | null {
  // --- AUTH ---
  if (method === 'POST' && url.endsWith('/api/auth/login')) {
    return handleLogin(body as { email: string; password: string });
  }
  if (method === 'POST' && url.endsWith('/api/auth/register')) {
    return handleRegister(body as Partial<User> & { password: string });
  }

  // --- TRANSACTIONS ---
  if (method === 'GET' && url.includes('/api/transactions/pending')) {
    return handleGetPendingTransactions();
  }
  if (method === 'POST' && url.match(/\/api\/transactions\/[^/]+\/receipt$/)) {
    const id = extractId(url, '/api/transactions/', '/receipt');
    return handleUploadReceipt(id, body);
  }
  if (method === 'POST' && url.match(/\/api\/transactions\/[^/]+\/verify$/)) {
    const id = extractId(url, '/api/transactions/', '/verify');
    return handleVerifyTransaction(id);
  }
  if (method === 'POST' && url.match(/\/api\/transactions\/[^/]+\/deny$/)) {
    const id = extractId(url, '/api/transactions/', '/deny');
    return handleDenyTransaction(id, body as { motivo: string });
  }
  if (method === 'POST' && url.match(/\/api\/transactions\/[^/]+\/complete$/)) {
    const id = extractId(url, '/api/transactions/', '/complete');
    return handleCompleteTransaction(id);
  }
  if (method === 'GET' && url.match(/\/api\/transactions\/[^/?]+$/) && !url.includes('?')) {
    const id = url.split('/api/transactions/')[1];
    return handleGetTransactionById(id);
  }
  if (method === 'GET' && url.includes('/api/transactions')) {
    return handleGetTransactions(url);
  }
  if (method === 'POST' && url.endsWith('/api/transactions')) {
    return handleCreateTransaction(body as Partial<Transaction>);
  }

  // --- ACCOUNTS ---
  if (method === 'GET' && url.includes('/api/accounts')) {
    return handleGetAccounts(url);
  }
  if (method === 'POST' && url.endsWith('/api/accounts')) {
    return handleCreateAccount(body as Partial<BankAccount>);
  }
  if (method === 'PUT' && url.match(/\/api\/accounts\/[^/]+$/)) {
    const id = url.split('/api/accounts/')[1];
    return handleUpdateAccount(id, body as Partial<BankAccount>);
  }
  if (method === 'DELETE' && url.match(/\/api\/accounts\/[^/]+$/)) {
    const id = url.split('/api/accounts/')[1];
    return handleDeleteAccount(id);
  }

  // --- BANKS ---
  if (method === 'POST' && url.endsWith('/api/banks')) {
    return handleCreateBank(body as Partial<Bank>);
  }
  if (method === 'PUT' && url.match(/\/api\/banks\/[^/]+$/)) {
    const id = url.split('/api/banks/')[1];
    return handleUpdateBank(id, body as Partial<Bank>);
  }
  if (method === 'PATCH' && url.match(/\/api\/banks\/[^/]+\/toggle$/)) {
    const id = extractId(url, '/api/banks/', '/toggle');
    return handleToggleBank(id);
  }
  if (method === 'GET' && url.includes('/api/banks')) {
    return handleGetBanks(url);
  }

  // --- USERS ---
  if (method === 'PATCH' && url.match(/\/api\/users\/[^/]+\/role$/)) {
    const id = extractId(url, '/api/users/', '/role');
    return handleChangeUserRole(id, body as { rol: string });
  }
  if (method === 'GET' && url.includes('/api/users')) {
    return handleGetUsers();
  }

  // --- RATES (Manual) ---
  if (method === 'POST' && url.endsWith('/api/rates/manual/clear')) {
    return { status: 200, body: null };
  }
  if (method === 'POST' && url.endsWith('/api/rates/manual')) {
    return { status: 200, body: null };
  }

  return null;
}

// --- Helper ---
function extractId(url: string, prefix: string, suffix: string): string {
  const afterPrefix = url.split(prefix)[1];
  return afterPrefix.split(suffix)[0];
}

function getUrlParams(url: string): URLSearchParams {
  const queryString = url.split('?')[1] || '';
  return new URLSearchParams(queryString);
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}`;
}

// --- AUTH Handlers ---
function handleLogin(body: { email: string; password: string }): MockResponse {
  const user = users.find(u => u.email === body.email);
  if (!user) {
    return { status: 401, body: { message: 'Credenciales inválidas' } };
  }
  // In mock mode, accept any password for existing users
  const { passwordHash, ...safeUser } = user;
  return { status: 200, body: safeUser };
}

function handleRegister(body: Partial<User> & { password: string }): MockResponse {
  const existingUser = users.find(u => u.email === body.email);
  if (existingUser) {
    return { status: 409, body: { message: 'El email ya se encuentra en uso' } };
  }

  const newUser: User = {
    id: generateId('usr'),
    nombres: body.nombres || '',
    apellidos: body.apellidos || '',
    telefono: body.telefono || '',
    tipoDocumento: body.tipoDocumento || 'CI',
    numeroDocumento: body.numeroDocumento || '',
    fechaNacimiento: body.fechaNacimiento || '',
    email: body.email || '',
    passwordHash: `$2b$10$simulated_${Date.now()}`,
    rol: 'cliente',
    fechaRegistro: new Date().toISOString()
  };

  users.push(newUser);
  const { passwordHash, ...safeUser } = newUser;
  return { status: 201, body: safeUser };
}

// --- TRANSACTION Handlers ---
function handleGetTransactions(url: string): MockResponse {
  const params = getUrlParams(url);
  const clienteId = params.get('clienteId');

  let result = [...transactions];
  if (clienteId) {
    result = result.filter(t => t.clienteId === clienteId);
  }

  return { status: 200, body: result };
}

function handleGetPendingTransactions(): MockResponse {
  const pending = transactions.filter(
    t => t.estado === 'pendiente_verificacion' || t.estado === 'verificado'
  );
  return { status: 200, body: pending };
}

function handleGetTransactionById(id: string): MockResponse {
  const transaction = transactions.find(t => t.id === id);
  if (!transaction) {
    return { status: 404, body: { message: 'Transacción no encontrada' } };
  }
  return { status: 200, body: transaction };
}

function handleCreateTransaction(body: Partial<Transaction>): MockResponse {
  const newTransaction: Transaction = {
    id: generateId('txn'),
    clienteId: body.clienteId || '',
    intermediarioId: body.intermediarioId || 'usr-002',
    montoOrigen: body.montoOrigen || 0,
    monedaOrigen: body.monedaOrigen || 'BOB',
    montoDestino: body.montoDestino || 0,
    monedaDestino: body.monedaDestino || 'PEN',
    tasaAplicada: body.tasaAplicada || 0,
    cuentaOrigenId: body.cuentaOrigenId || '',
    cuentaDestinoId: body.cuentaDestinoId || '',
    qrDestinoUrl: body.qrDestinoUrl || '',
    qrIntermediarioUrl: 'assets/images/mock/qr-intermediario-default.png',
    comprobanteClienteUrl: null,
    comprobanteIntermediarioUrl: null,
    estado: 'pendiente_deposito',
    motivoDenegacion: null,
    fechaCreacion: new Date().toISOString(),
    fechaActualizacion: new Date().toISOString()
  };

  transactions.push(newTransaction);
  return { status: 201, body: newTransaction };
}

function handleUploadReceipt(id: string, body: unknown): MockResponse {
  const transaction = transactions.find(t => t.id === id);
  if (!transaction) {
    return { status: 404, body: { message: 'Transacción no encontrada' } };
  }

  const data = body as { type?: string };
  const simulatedUrl = `assets/images/mock/comprobante-${Date.now()}.png`;

  if (data?.type === 'intermediario') {
    transaction.comprobanteIntermediarioUrl = simulatedUrl;
    transaction.estado = 'transferido';
  } else {
    transaction.comprobanteClienteUrl = simulatedUrl;
    transaction.estado = 'pendiente_verificacion';
  }
  transaction.fechaActualizacion = new Date().toISOString();

  return { status: 200, body: transaction };
}

function handleVerifyTransaction(id: string): MockResponse {
  const transaction = transactions.find(t => t.id === id);
  if (!transaction) {
    return { status: 404, body: { message: 'Transacción no encontrada' } };
  }

  transaction.estado = 'verificado';
  transaction.fechaActualizacion = new Date().toISOString();
  return { status: 200, body: transaction };
}

function handleDenyTransaction(id: string, body: { motivo: string }): MockResponse {
  const transaction = transactions.find(t => t.id === id);
  if (!transaction) {
    return { status: 404, body: { message: 'Transacción no encontrada' } };
  }

  transaction.estado = 'denegado';
  transaction.motivoDenegacion = body.motivo || 'Sin motivo especificado';
  transaction.fechaActualizacion = new Date().toISOString();
  return { status: 200, body: transaction };
}

function handleCompleteTransaction(id: string): MockResponse {
  const transaction = transactions.find(t => t.id === id);
  if (!transaction) {
    return { status: 404, body: { message: 'Transacción no encontrada' } };
  }

  transaction.estado = 'finalizado';
  transaction.fechaActualizacion = new Date().toISOString();
  return { status: 200, body: transaction };
}

// --- ACCOUNT Handlers ---
function handleGetAccounts(url: string): MockResponse {
  const params = getUrlParams(url);
  const userId = params.get('userId');
  const tipo = params.get('tipo');

  let result = [...accounts];
  if (userId) {
    result = result.filter(a => a.usuarioId === userId);
  }
  if (tipo) {
    result = result.filter(a => a.tipo === tipo);
  }

  return { status: 200, body: result };
}

function handleCreateAccount(body: Partial<BankAccount>): MockResponse {
  const newAccount: BankAccount = {
    id: generateId('acc'),
    usuarioId: body.usuarioId || '',
    bancoId: body.bancoId || '',
    numeroCuenta: body.numeroCuenta || '',
    nombreTitular: body.nombreTitular || '',
    tipo: body.tipo || 'origen',
    pais: body.pais || 'Bolivia',
    esYape: body.esYape || false
  };

  accounts.push(newAccount);
  return { status: 201, body: newAccount };
}

function handleUpdateAccount(id: string, body: Partial<BankAccount>): MockResponse {
  const index = accounts.findIndex(a => a.id === id);
  if (index === -1) {
    return { status: 404, body: { message: 'Cuenta no encontrada' } };
  }

  accounts[index] = { ...accounts[index], ...body, id };
  return { status: 200, body: accounts[index] };
}

function handleDeleteAccount(id: string): MockResponse {
  const index = accounts.findIndex(a => a.id === id);
  if (index === -1) {
    return { status: 404, body: { message: 'Cuenta no encontrada' } };
  }

  accounts.splice(index, 1);
  return { status: 204, body: null };
}

// --- BANK Handlers ---
function handleGetBanks(url: string): MockResponse {
  const params = getUrlParams(url);
  const pais = params.get('pais');
  const includeInactive = params.get('includeInactive');

  let result = [...banks];
  if (pais) {
    result = result.filter(b => b.pais === pais);
  }
  // By default, only return active banks unless includeInactive is set
  if (!includeInactive) {
    result = result.filter(b => b.activo);
  }

  return { status: 200, body: result };
}

function handleCreateBank(body: Partial<Bank>): MockResponse {
  const newBank: Bank = {
    id: generateId('bank'),
    nombre: body.nombre || '',
    pais: body.pais || 'Bolivia',
    activo: body.activo !== undefined ? body.activo : true,
    logoUrl: body.logoUrl || `assets/images/banks/${(body.nombre || 'default').toLowerCase().replace(/\s+/g, '-')}.png`,
  };

  banks.push(newBank);
  return { status: 201, body: newBank };
}

function handleUpdateBank(id: string, body: Partial<Bank>): MockResponse {
  const index = banks.findIndex(b => b.id === id);
  if (index === -1) {
    return { status: 404, body: { message: 'Banco no encontrado' } };
  }

  banks[index] = { ...banks[index], ...body, id };
  return { status: 200, body: banks[index] };
}

function handleToggleBank(id: string): MockResponse {
  const bank = banks.find(b => b.id === id);
  if (!bank) {
    return { status: 404, body: { message: 'Banco no encontrado' } };
  }

  bank.activo = !bank.activo;
  return { status: 200, body: bank };
}

// --- USER Handlers ---
function handleGetUsers(): MockResponse {
  const safeUsers = users.map(({ passwordHash, ...rest }) => rest);
  return { status: 200, body: safeUsers };
}

function handleChangeUserRole(id: string, body: { rol: string }): MockResponse {
  const user = users.find(u => u.id === id);
  if (!user) {
    return { status: 404, body: { message: 'Usuario no encontrado' } };
  }

  user.rol = body.rol as User['rol'];
  const { passwordHash, ...safeUser } = user;
  return { status: 200, body: safeUser };
}

// --- INTERCEPTOR ---
export const mockApiInterceptor: HttpInterceptorFn = (req, next) => {
  // Routes that pass through to the real API
  if (req.url.includes('exchangerate-api.com') || req.url.includes('api.exchangerate')) {
    return next(req);
  }

  // Simulate responses for internal routes
  const mockResponse = getMockResponse(req.method, req.url, req.body);
  if (mockResponse) {
    return of(new HttpResponse({
      status: mockResponse.status,
      body: mockResponse.body
    })).pipe(delay(300)); // Simulate latency
  }

  return next(req);
};
