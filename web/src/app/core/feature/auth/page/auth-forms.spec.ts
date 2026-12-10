import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { LoginPage, RegisterPage } from './index';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('Auth forms', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginPage, RegisterPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('should display the login form', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('#login-email')).not.toBeNull();
    expect(element.querySelector('#login-password')).not.toBeNull();
  });

  it('should display the register form', () => {
    const fixture = TestBed.createComponent(RegisterPage);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('#register-email')).not.toBeNull();
    expect(element.querySelector('#register-password')).not.toBeNull();
  });

  it('should reject an empty login form', async () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;

    element
      .querySelector('form')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    await fixture.whenStable();

    expect(element.textContent).toContain('Adresse e-mail requise.');
    expect(element.textContent).toContain('Mot de passe requis.');
  });

  it('should reject a short registration password', async () => {
    const fixture = TestBed.createComponent(RegisterPage);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const password = element.querySelector<HTMLInputElement>('#register-password')!;

    password.value = '123';
    password.dispatchEvent(new Event('input', { bubbles: true }));

    element
      .querySelector('form')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    await fixture.whenStable();

    expect(element.textContent).toContain('Minimum 15 caractères.');
  });
});
