import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { of, throwError } from 'rxjs';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { LoginComponent } from './login.component';
import { AuthService } from '../../../core/services/auth.service';
import { User } from '../../../core/models/user.model';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let authService: jasmine.SpyObj<AuthService>;
  let router: Router;

  const mockUser: User = {
    id: '1',
    nombres: 'Juan',
    apellidos: 'Pérez',
    telefono: '+59172237251',
    tipoDocumento: 'CI',
    numeroDocumento: '12345678',
    fechaNacimiento: '1990-01-01',
    email: 'juan@test.com',
    passwordHash: 'hashed',
    rol: 'cliente',
    fechaRegistro: '2024-01-01T00:00:00Z',
  };

  beforeEach(async () => {
    const authSpy = jasmine.createSpyObj('AuthService', ['login', 'getRedirectUrlForRole']);

    await TestBed.configureTestingModule({
      imports: [LoginComponent, ReactiveFormsModule],
      providers: [
        { provide: AuthService, useValue: authSpy },
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideAnimationsAsync(),
      ],
    }).compileComponents();

    authService = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have an invalid form when empty', () => {
    expect(component.loginForm.valid).toBeFalse();
  });

  it('should require email', () => {
    const emailControl = component.loginForm.get('email')!;
    emailControl.setValue('');
    expect(emailControl.hasError('required')).toBeTrue();
  });

  it('should validate email format', () => {
    const emailControl = component.loginForm.get('email')!;
    emailControl.setValue('invalid-email');
    expect(emailControl.hasError('emailFormat')).toBeTrue();
  });

  it('should accept valid email', () => {
    const emailControl = component.loginForm.get('email')!;
    emailControl.setValue('user@example.com');
    expect(emailControl.valid).toBeTrue();
  });

  it('should require password', () => {
    const passwordControl = component.loginForm.get('password')!;
    passwordControl.setValue('');
    expect(passwordControl.hasError('required')).toBeTrue();
  });

  it('should have a valid form with valid inputs', () => {
    component.loginForm.setValue({
      email: 'user@example.com',
      password: 'Password1',
    });
    expect(component.loginForm.valid).toBeTrue();
  });

  it('should not submit when form is invalid', () => {
    component.onSubmit();
    expect(authService.login).not.toHaveBeenCalled();
  });

  it('should mark all fields as touched when submitting invalid form', () => {
    component.onSubmit();
    expect(component.loginForm.get('email')!.touched).toBeTrue();
    expect(component.loginForm.get('password')!.touched).toBeTrue();
  });

  it('should call authService.login on valid submit', fakeAsync(() => {
    authService.login.and.returnValue(of(mockUser));
    authService.getRedirectUrlForRole.and.returnValue('/cliente');
    spyOn(router, 'navigate');

    component.loginForm.setValue({
      email: 'juan@test.com',
      password: 'Password1',
    });

    component.onSubmit();
    tick();

    expect(authService.login).toHaveBeenCalledWith('juan@test.com', 'Password1');
  }));

  it('should redirect to correct dashboard on successful login', fakeAsync(() => {
    authService.login.and.returnValue(of(mockUser));
    authService.getRedirectUrlForRole.and.returnValue('/cliente');
    spyOn(router, 'navigate');

    component.loginForm.setValue({
      email: 'juan@test.com',
      password: 'Password1',
    });

    component.onSubmit();
    tick();

    expect(authService.getRedirectUrlForRole).toHaveBeenCalledWith('cliente');
    expect(router.navigate).toHaveBeenCalledWith(['/cliente']);
  }));

  it('should redirect intermediario to /intermediario', fakeAsync(() => {
    const intermediarioUser = { ...mockUser, rol: 'intermediario' as const };
    authService.login.and.returnValue(of(intermediarioUser));
    authService.getRedirectUrlForRole.and.returnValue('/intermediario');
    spyOn(router, 'navigate');

    component.loginForm.setValue({
      email: 'inter@test.com',
      password: 'Password1',
    });

    component.onSubmit();
    tick();

    expect(router.navigate).toHaveBeenCalledWith(['/intermediario']);
  }));

  it('should redirect admin to /admin', fakeAsync(() => {
    const adminUser = { ...mockUser, rol: 'administrador' as const };
    authService.login.and.returnValue(of(adminUser));
    authService.getRedirectUrlForRole.and.returnValue('/admin');
    spyOn(router, 'navigate');

    component.loginForm.setValue({
      email: 'admin@test.com',
      password: 'Password1',
    });

    component.onSubmit();
    tick();

    expect(router.navigate).toHaveBeenCalledWith(['/admin']);
  }));

  it('should show generic error message on login failure', fakeAsync(() => {
    authService.login.and.returnValue(throwError(() => new Error('Unauthorized')));

    component.loginForm.setValue({
      email: 'wrong@test.com',
      password: 'WrongPass1',
    });

    component.onSubmit();
    tick();

    expect(component.loginError()).toBe('Las credenciales ingresadas son inválidas.');
  }));

  it('should set isLoading to true during login and false after', fakeAsync(() => {
    authService.login.and.returnValue(of(mockUser));
    authService.getRedirectUrlForRole.and.returnValue('/cliente');
    spyOn(router, 'navigate');

    component.loginForm.setValue({
      email: 'juan@test.com',
      password: 'Password1',
    });

    component.onSubmit();
    expect(component.isLoading()).toBeTrue();

    tick();
    expect(component.isLoading()).toBeFalse();
  }));

  it('should clear error message on new submit attempt', fakeAsync(() => {
    authService.login.and.returnValue(throwError(() => new Error('Unauthorized')));

    component.loginForm.setValue({
      email: 'wrong@test.com',
      password: 'WrongPass1',
    });

    component.onSubmit();
    tick();
    expect(component.loginError()).toBeTruthy();

    // Second attempt
    authService.login.and.returnValue(of(mockUser));
    authService.getRedirectUrlForRole.and.returnValue('/cliente');
    spyOn(router, 'navigate');

    component.onSubmit();
    expect(component.loginError()).toBeNull();

    tick();
  }));
});
