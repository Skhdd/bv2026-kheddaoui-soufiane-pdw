import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, take } from 'rxjs';
import { ApiErrorService } from '@core/api';
import { Alert, Button, FormField, NotificationService } from '@core/component';
import { AppRoutes } from '@core/data';
import { AUTH_EMAIL_MAX_LENGTH, LOGIN_PASSWORD_MAX_LENGTH } from '../../data/constant';
import { AuthService } from '../../service';

@Component({
  selector: 'app-login-page',
  imports: [Alert, Button, FormField, ReactiveFormsModule, RouterLink],
  templateUrl: './login-page.html',
  styleUrl: './login-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginPage {
  protected readonly AppRoutes = AppRoutes;

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly formBuilder = inject(FormBuilder);
  private readonly notifications = inject(NotificationService);
  private readonly errors = inject(ApiErrorService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly loading = signal(false);
  protected readonly formMessage = signal<string | null>(null);
  protected readonly emailServerError = signal<string | null>(null);
  protected readonly passwordServerError = signal<string | null>(null);

  protected readonly registered = this.route.snapshot.queryParamMap.get('registered') === '1';

  protected readonly form = this.formBuilder.nonNullable.group({
    email: [
      this.route.snapshot.queryParamMap.get('email') ?? '',
      [Validators.required, Validators.email, Validators.maxLength(AUTH_EMAIL_MAX_LENGTH)],
    ],
    password: ['', [Validators.required, Validators.maxLength(LOGIN_PASSWORD_MAX_LENGTH)]],
  });

  submit(): void {
    if (this.loading()) return;

    this.formMessage.set(null);
    this.emailServerError.set(null);
    this.passwordServerError.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();

      const fieldId = this.form.controls.email.invalid ? 'login-email' : 'login-password';

      this.host.nativeElement.querySelector<HTMLInputElement>(`#${fieldId}`)?.focus();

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
            this.formMessage.set('La connexion n’a pas pu être confirmée.');
            return;
          }

          this.notifications.success('Connexion réussie. Bienvenue dans HOOS.');

          void this.router.navigateByUrl(this.safeReturnUrl());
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
    if (control.hasError('maxlength')) return 'Mot de passe trop long.';

    return null;
  }

  private safeReturnUrl(): string {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');

    if (
      !returnUrl ||
      !returnUrl.startsWith('/') ||
      returnUrl.startsWith('//') ||
      returnUrl.includes('\\') ||
      returnUrl.startsWith(AppRoutes.AUTH)
    ) {
      return AppRoutes.SECURE_HOME;
    }

    return returnUrl;
  }
}
