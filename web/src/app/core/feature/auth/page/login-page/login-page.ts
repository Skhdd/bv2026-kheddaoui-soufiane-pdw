import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize, take } from 'rxjs';
import { Alert, Button, FormField } from '@core/component';
import { AppRoutes } from '@core/data';
import { AUTH_EMAIL_MAX_LENGTH, LOGIN_PASSWORD_MAX_LENGTH } from '../../data/constant';
import { AuthService } from '../../service';

@Component({
  selector: 'app-login-page',
  imports: [Alert, Button, FormField, ReactiveFormsModule, RouterLink],
  templateUrl: './login-page.html',
  styleUrl: './login-page.scss',
})
export class LoginPage {
  protected readonly AppRoutes = AppRoutes;

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);

  protected readonly loading = signal(false);
  protected readonly formMessage = signal<string | null>(null);

  protected readonly form = this.formBuilder.nonNullable.group({
    email: [
      '',
      [Validators.required, Validators.email, Validators.maxLength(AUTH_EMAIL_MAX_LENGTH)],
    ],
    password: ['', [Validators.required, Validators.maxLength(LOGIN_PASSWORD_MAX_LENGTH)]],
  });

  submit(): void {
    if (this.loading()) return;

    this.formMessage.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);

    this.auth
      .login({
        email: this.form.controls.email.value.trim(),
        password: this.form.controls.password.value,
      })
      .pipe(
        take(1),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (response) => {
          if (!response.result || !response.data?.authenticated) {
            this.formMessage.set('Connexion impossible.');
            return;
          }

          this.form.reset();
          void this.router.navigateByUrl(AppRoutes.SECURE_HOME);
        },
        error: () => {
          this.formMessage.set('Connexion impossible.');
        },
      });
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
    if (control.hasError('maxlength')) return 'Mot de passe trop long.';

    return null;
  }
}
