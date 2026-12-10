import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Alert, Button, FormField } from '@core/component';
import { AppRoutes } from '@core/data';
import {
  AUTH_EMAIL_MAX_LENGTH,
  REGISTER_PASSWORD_MIN_LENGTH,
  REGISTER_PASSWORD_MAX_LENGTH,
} from '../../data/constant';

@Component({
  selector: 'app-register-page',
  imports: [Alert, Button, FormField, ReactiveFormsModule, RouterLink],
  templateUrl: './register-page.html',
  styleUrl: './register-page.scss',
})
export class RegisterPage {
  protected readonly AppRoutes = AppRoutes;
  private readonly formBuilder = inject(FormBuilder);

  protected readonly loading = signal(false);
  protected readonly formMessage = signal<string | null>(null);

  protected readonly form = this.formBuilder.nonNullable.group({
    email: [
      '',
      [Validators.required, Validators.email, Validators.maxLength(AUTH_EMAIL_MAX_LENGTH)],
    ],
    password: [
      '',
      [
        Validators.required,
        Validators.minLength(REGISTER_PASSWORD_MIN_LENGTH),
        Validators.maxLength(REGISTER_PASSWORD_MAX_LENGTH),
      ],
    ],
  });

  submit(): void {
    this.formMessage.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.formMessage.set('Formulaire valide. Inscription API à venir.');
  }

  emailError(): string | null {
    const control = this.form.controls.email;

    if (!control.touched) return null;
    if (control.hasError('required')) return 'Adresse e-mail requise.';
    if (control.hasError('email')) return 'Adresse e-mail invalide.';
    if (control.hasError('maxlength')) return 'Adresse e-mail trop longue.';

    return null;
  }

  passwordError(): string | null {
    const control = this.form.controls.password;

    if (!control.touched) return null;
    if (control.hasError('required')) return 'Mot de passe requis.';
    if (control.hasError('minlength')) return 'Minimum 15 caractères.';
    if (control.hasError('maxlength')) return 'Maximum 128 caractères.';

    return null;
  }
}
