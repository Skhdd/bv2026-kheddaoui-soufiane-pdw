import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { apiCredentialsInterceptor, csrfInterceptor, refreshInterceptor } from '@core/api';
import { AuthService } from '@auth/service';
import { LoaderService } from '@core/service';
import { initializeApplication } from './app.initializer';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(
      withInterceptors([apiCredentialsInterceptor, refreshInterceptor, csrfInterceptor]),
    ),
    provideRouter(routes),
    provideAppInitializer(() =>
      initializeApplication(inject(AuthService), inject(LoaderService), inject(Router)),
    ),
  ],
};
