import { TestBed } from '@angular/core/testing';
import { LoaderService } from '@core/service';
import { describe, expect, it } from 'vitest';
import { GlobalLoader } from './global-loader';

describe('GlobalLoader', () => {
  it('renders the overlay only during loading', async () => {
    const fixture = TestBed.createComponent(GlobalLoader);
    const loader = TestBed.inject(LoaderService);

    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role=status]')).toBeNull();

    loader.start();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('[role=status]')).not.toBeNull();

    loader.stop();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('[role=status]')).toBeNull();
  });
});
