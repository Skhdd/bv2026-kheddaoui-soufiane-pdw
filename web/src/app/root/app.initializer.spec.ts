import { Event, NavigationEnd } from '@angular/router';
import { Subject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { LoaderService } from '@core/service';
import { initializeApplication } from './app.initializer';

describe('initializeApplication', () => {
  it('waits for restoration and navigation before hiding loader', async () => {
    const session = new Subject<boolean>();
    const events = new Subject<Event>();
    const loader = new LoaderService();

    initializeApplication({ restoreSession: () => session }, loader, { events });

    expect(loader.isLoading()).toBe(true);

    session.next(true);

    await Promise.resolve();

    expect(loader.isLoading()).toBe(true);

    events.next(new NavigationEnd(1, '/', '/'));

    await vi.waitFor(() => {
      expect(loader.isLoading()).toBe(false);
    });
  });
});
