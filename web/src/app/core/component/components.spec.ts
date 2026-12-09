import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { Alert, Brand, Button, FormField } from './index';

@Component({
  imports: [Alert, Brand, Button, FormField],
  template: `
    <app-brand />

    <app-button [loading]="loading()">Continuer</app-button>

    <app-form-field label="Adresse e-mail" fieldId="email" error="Champ requis">
      <input id="email" />
    </app-form-field>

    <app-alert
      message="Une erreur est survenue"
      variant="error"
      [dismissible]="true"
      (dismissed)="dismissed = true"
    />
  `,
})
class TestHost {
  readonly loading = signal(false);
  dismissed = false;
}

describe('Shared components', () => {
  function createHost() {
    const fixture = TestBed.createComponent(TestHost);
    fixture.detectChanges();
    return fixture;
  }

  it('should render the HOOS brand', () => {
    const fixture = createHost();

    expect(fixture.nativeElement.querySelector('.brand').textContent).toContain('HOOS');
  });

  it('should disable the button while loading', async () => {
    const fixture = createHost();

    const button: HTMLButtonElement = fixture.nativeElement.querySelector('.button');

    expect(button.disabled).toBe(false);

    fixture.componentInstance.loading.set(true);
    await fixture.whenStable();

    expect(button.disabled).toBe(true);
  });

  it('should render the field label and error', () => {
    const fixture = createHost();

    expect(fixture.nativeElement.querySelector('label').getAttribute('for')).toBe('email');

    expect(fixture.nativeElement.querySelector('.form-field__error').textContent).toContain(
      'Champ requis',
    );
  });

  it('should emit the alert dismissal event', () => {
    const fixture = createHost();

    fixture.nativeElement.querySelector('.alert button').click();

    expect(fixture.componentInstance.dismissed).toBe(true);
  });
});
