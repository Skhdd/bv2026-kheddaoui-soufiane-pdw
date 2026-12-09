import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-alert',
  templateUrl: './alert.html',
  styleUrl: './alert.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Alert {
  readonly message = input.required<string>();
  readonly variant = input<'success' | 'error' | 'info'>('info');
  readonly dismissible = input(false);

  readonly dismissed = output<void>();
}
