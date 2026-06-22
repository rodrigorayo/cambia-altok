import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { InputText } from 'primeng/inputtext';
import { Password } from 'primeng/password';
import { Select } from 'primeng/select';
import { DatePicker } from 'primeng/datepicker';
import { Button } from 'primeng/button';
import { AuthService, RegisterDto } from '../../../core/services/auth.service';
import { passwordValidator } from '../../../shared/validators/password.validator';
import { emailFormatValidator } from '../../../shared/validators/email.validator';

interface DocumentTypeOption {
  label: string;
  value: 'DNI' | 'CI';
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    InputText,
    Password,
    Select,
    DatePicker,
    Button,
  ],
  templateUrl: './register.component.html',
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly isSubmitting = signal(false);
  readonly serverError = signal<string | null>(null);

  readonly documentTypeOptions: DocumentTypeOption[] = [
    { label: 'DNI (Perú)', value: 'DNI' },
    { label: 'CI (Bolivia)', value: 'CI' },
  ];

  readonly maxDate = new Date(); // Cannot select future dates for birth date

  readonly registerForm: FormGroup = this.fb.group({
    nombres: ['', [Validators.required]],
    apellidos: ['', [Validators.required]],
    telefono: ['', [Validators.required]],
    tipoDocumento: [this.documentTypeOptions[1], [Validators.required]],
    numeroDocumento: ['', [Validators.required]],
    fechaNacimiento: [null as Date | null, [Validators.required]],
    email: ['', [Validators.required, emailFormatValidator()]],
    password: ['', [Validators.required, passwordValidator()]],
  });

  get passwordCriteria() {
    const control = this.registerForm.get('password');
    const value = control?.value || '';
    return {
      minLength: value.length >= 8,
      uppercase: /[A-Z]/.test(value),
      lowercase: /[a-z]/.test(value),
      number: /[0-9]/.test(value),
    };
  }

  get allCriteriaMet(): boolean {
    const criteria = this.passwordCriteria;
    return criteria.minLength && criteria.uppercase && criteria.lowercase && criteria.number;
  }

  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.serverError.set(null);

    const formValue = this.registerForm.value;
    const fechaNacimiento = formValue.fechaNacimiento
      ? (formValue.fechaNacimiento as Date).toISOString().split('T')[0]
      : '';

    const registerData: RegisterDto = {
      nombres: formValue.nombres,
      apellidos: formValue.apellidos,
      telefono: formValue.telefono,
      tipoDocumento: formValue.tipoDocumento.value,
      numeroDocumento: formValue.numeroDocumento,
      fechaNacimiento,
      email: formValue.email,
      password: formValue.password,
    };

    this.authService.register(registerData).subscribe({
      next: (user) => {
        this.isSubmitting.set(false);
        const redirectUrl = this.authService.getRedirectUrlForRole(user.rol);
        this.router.navigate([redirectUrl]);
      },
      error: (err: HttpErrorResponse) => {
        this.isSubmitting.set(false);
        if (err.status === 409) {
          this.serverError.set('El email ya se encuentra en uso');
        } else {
          this.serverError.set('Ocurrió un error al registrar. Intente nuevamente.');
        }
      },
    });
  }
}
