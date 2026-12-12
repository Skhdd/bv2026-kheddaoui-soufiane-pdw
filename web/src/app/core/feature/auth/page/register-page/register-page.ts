import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, take } from 'rxjs';
import { ApiErrorService } from '@core/api';
import { Alert, Button, FormField, NotificationService } from '@core/component';
import { AppRoutes } from '@core/data';
import {
  AUTH_EMAIL_MAX_LENGTH,
  REGISTER_PASSWORD_MIN_LENGTH,
  REGISTER_PASSWORD_MAX_LENGTH,
} from '../../data';
import { AuthService } from '../../service';

@Component({
  selector: 'app-register-page',
  imports: [Alert, Button, FormField, ReactiveFormsModule, RouterLink],
  templateUrl: './register-page.html',
  styleUrl: './register-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegisterPage {
  protected readonly AppRoutes = AppRoutes;

  private readonly formBuilder = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly notifications = inject(NotificationService);
  private readonly errors = inject(ApiErrorService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly loading = signal(false);
  protected readonly formMessage = signal<string | null>(null);
  protected readonly emailServerError = signal<string | null>(null);
  protected readonly passwordServerError = signal<string | null>(null);

  protected readonly form = this.formBuilder.nonNullable.group({
    email: [
      this.route.snapshot.queryParamMap.get('email') ?? '',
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
    if (this.loading()) return;

    this.formMessage.set(null);
    this.emailServerError.set(null);
    this.passwordServerError.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();

      const fieldId = this.form.controls.email.invalid ? 'register-email' : 'register-password';

      this.host.nativeElement.querySelector<HTMLInputElement>(`#${fieldId}`)?.focus();

      return;
    }

    const email = this.form.controls.email.value.trim();

    this.loading.set(true);

    this.auth
      .register({
        email,
        password: this.form.controls.password.value,
      })
      .pipe(
        take(1),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (response) => {
          if (!response.result || !response.data) {
            this.formMessage.set('L’inscription n’a pas pu être confirmée.');
            return;
          }

          this.notifications.success('Votre compte a été créé.');

          void this.router.navigate([AppRoutes.AUTH_LOGIN], {
            queryParams: {
              registered: '1',
              email,
            },
          });
        },
        error: (error: unknown) => {
          const normalized = this.errors.normalize(error);

          this.emailServerError.set(this.errors.fieldMessage(normalized, 'email'));
          this.passwordServerError.set(this.errors.fieldMessage(normalized, 'password'));
          this.formMessage.set(normalized.userMessage);
        },
      });
  }

  emailError(): string | null {
    const control = this.form.controls.email;

    if (this.emailServerError()) return this.emailServerError();
    if (!control.touched) return null;
    if (control.hasError('required')) return 'Adresse e-mail requise.';
    if (control.hasError('email')) return 'Adresse e-mail invalide.';
    if (control.hasError('maxlength')) return 'Adresse e-mail trop longue.';

    return null;
  }

  passwordError(): string | null {
    const control = this.form.controls.password;

    if (this.passwordServerError()) return this.passwordServerError();
    if (!control.touched) return null;
    if (control.hasError('required')) return 'Mot de passe requis.';
    if (control.hasError('minlength')) return 'Minimum 15 caractères.';
    if (control.hasError('maxlength')) return 'Maximum 128 caractères.';

    return null;
  }
}
