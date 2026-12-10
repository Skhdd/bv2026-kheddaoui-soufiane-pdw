import { describe, expect, it } from 'vitest';
import { LoaderStatus } from '@core/data';
import { LoaderService } from './loader.service';

describe('LoaderService', () => {
  it('should be idle initially', () => {
    const service = new LoaderService();

    expect(service.status()).toBe(LoaderStatus.Idle);
    expect(service.isLoading()).toBe(false);
  });

  it('should update the loading status and message', () => {
    const service = new LoaderService();

    service.start();

    expect(service.isLoading()).toBe(true);

    service.setStatus(LoaderStatus.CheckingSession);

    expect(service.status()).toBe(LoaderStatus.CheckingSession);
    expect(service.message()).toBe('Vérification de votre session...');
  });

  it('should stop loading', () => {
    const service = new LoaderService();

    service.start();
    service.stop();

    expect(service.status()).toBe(LoaderStatus.Ready);
    expect(service.isLoading()).toBe(false);
    expect(service.message()).toBe('');
  });
});
