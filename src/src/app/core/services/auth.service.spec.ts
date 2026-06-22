import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { AuthService, RegisterDto } from './auth.service';
import { User } from '../models/user.model';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  const mockUser: User = {
    id: '1',
    nombres: 'Juan',
    apellidos: 'Pérez',
    telefono: '+59172237251',
    tipoDocumento: 'CI',
    numeroDocumento: '12345678',
    fechaNacimiento: '1990-01-15',
    email: 'juan@example.com',
    passwordHash: 'hashed_password',
    rol: 'cliente',
    fechaRegistro: '2024-01-01T00:00:00Z',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('initial state', () => {
    it('should not be authenticated initially', () => {
      expect(service.isAuthenticated()).toBeFalse();
    });

    it('should have null userRole initially', () => {
      expect(service.userRole()).toBeNull();
    });

    it('should return null from getCurrentUser initially', () => {
      expect(service.getCurrentUser()()).toBeNull();
    });
  });

  describe('login', () => {
    it('should POST to /api/auth/login and set currentUser on success', () => {
      service.login('juan@example.com', 'Password1').subscribe((user) => {
        expect(user).toEqual(mockUser);
      });

      const req = httpMock.expectOne('/api/auth/login');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ email: 'juan@example.com', password: 'Password1' });
      req.flush(mockUser);

      expect(service.isAuthenticated()).toBeTrue();
      expect(service.userRole()).toBe('cliente');
      expect(service.getCurrentUser()()).toEqual(mockUser);
    });

    it('should not set currentUser on login failure', () => {
      service.login('wrong@example.com', 'wrong').subscribe({
        error: (err) => {
          expect(err.status).toBe(401);
        },
      });

      const req = httpMock.expectOne('/api/auth/login');
      req.flush({ message: 'Invalid credentials' }, { status: 401, statusText: 'Unauthorized' });

      expect(service.isAuthenticated()).toBeFalse();
      expect(service.getCurrentUser()()).toBeNull();
    });
  });

  describe('register', () => {
    const registerData: RegisterDto = {
      nombres: 'Juan',
      apellidos: 'Pérez',
      telefono: '+59172237251',
      tipoDocumento: 'CI',
      numeroDocumento: '12345678',
      fechaNacimiento: '1990-01-15',
      email: 'juan@example.com',
      password: 'Password1',
    };

    it('should POST to /api/auth/register and set currentUser on success', () => {
      service.register(registerData).subscribe((user) => {
        expect(user).toEqual(mockUser);
      });

      const req = httpMock.expectOne('/api/auth/register');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(registerData);
      req.flush(mockUser);

      expect(service.isAuthenticated()).toBeTrue();
      expect(service.userRole()).toBe('cliente');
    });
  });

  describe('logout', () => {
    it('should clear currentUser and set isAuthenticated to false', () => {
      // First login
      service.login('juan@example.com', 'Password1').subscribe();
      httpMock.expectOne('/api/auth/login').flush(mockUser);

      expect(service.isAuthenticated()).toBeTrue();

      // Then logout
      service.logout();

      expect(service.isAuthenticated()).toBeFalse();
      expect(service.userRole()).toBeNull();
      expect(service.getCurrentUser()()).toBeNull();
    });
  });

  describe('getRedirectUrlForRole', () => {
    it('should return /cliente for cliente role', () => {
      expect(service.getRedirectUrlForRole('cliente')).toBe('/cliente');
    });

    it('should return /intermediario for intermediario role', () => {
      expect(service.getRedirectUrlForRole('intermediario')).toBe('/intermediario');
    });

    it('should return /admin for administrador role', () => {
      expect(service.getRedirectUrlForRole('administrador')).toBe('/admin');
    });
  });
});
