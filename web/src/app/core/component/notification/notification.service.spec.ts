import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let service: NotificationService;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({});
    service = TestBed.inject(NotificationService);
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('should add success and error notifications', () => {
    service.success('Connexion réussie');
    service.error('Une erreur est survenue');

    expect(service.items()).toEqual([
      { id: 1, message: 'Connexion réussie', tone: 'success' },
      { id: 2, message: 'Une erreur est survenue', tone: 'error' },
    ]);
  });

  it('should dismiss a notification by id', () => {
    service.success('Premier message');
    service.error('Deuxième message');

    service.dismiss(1);

    expect(service.items()).toHaveLength(1);
    expect(service.items()[0].id).toBe(2);
  });

  it('should automatically dismiss a notification after five seconds', () => {
    service.success('Connexion réussie');

    vi.advanceTimersByTime(4999);
    expect(service.items()).toHaveLength(1);

    vi.advanceTimersByTime(1);
    expect(service.items()).toHaveLength(0);
  });
});
