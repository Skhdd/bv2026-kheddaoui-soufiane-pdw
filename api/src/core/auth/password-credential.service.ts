import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { PasswordCredentialEntity } from './data';
import { PasswordHasherService, PasswordPolicyService } from './security';

@Injectable()
export class PasswordCredentialService {
  private readonly maxAttempts = 5;
  private readonly lockDurationSeconds = 15 * 60;

  constructor(
    @InjectRepository(PasswordCredentialEntity)
    private readonly credentials: Repository<PasswordCredentialEntity>,
    private readonly policy: PasswordPolicyService,
    private readonly hasher: PasswordHasherService,
  ) {}

  async create(accountId: string, password: string): Promise<void> {
    this.policy.assertValid(password);

    const existing = await this.credentials.findOne({
      where: { accountId },
    });

    if (existing) {
      throw new ConflictException('Ce compte possede deja un mot de passe');
    }

    const passwordHash = await this.hasher.hash(password);

    const credential = this.credentials.create({
      accountId,
      passwordHash,
      hashVersion: 1,
      failedAttempts: 0,
      lockedUntil: null,
      disabledAt: null,
      lastUsedAt: null,
      changedAt: new Date(),
    });

    await this.credentials.save(credential);
  }

  async verify(accountId: string, password: string): Promise<boolean> {
    const credential = await this.credentials.findOne({
      where: { accountId },
    });

    if (!credential || credential.disabledAt !== null) {
      return false;
    }

    const now = new Date();

    if (credential.lockedUntil && credential.lockedUntil > now) {
      return false;
    }

    const valid = await this.hasher.verify(credential.passwordHash, password);

    if (!valid) {
      const nextAttempts =
        'CASE WHEN locked_until IS NOT NULL THEN 1 ELSE failed_attempts + 1 END';

      await this.credentials
        .createQueryBuilder()
        .update(PasswordCredentialEntity)
        .set({
          failedAttempts: () => nextAttempts,
          lockedUntil: () =>
            `CASE WHEN (${nextAttempts}) >= :maxAttempts
             THEN CURRENT_TIMESTAMP + (CAST(:lockDurationSeconds AS integer) * INTERVAL '1 second')
             ELSE NULL END`,
        })
        .where('id = :id', { id: credential.id })
        .andWhere('disabled_at IS NULL')
        .andWhere('(locked_until IS NULL OR locked_until <= CURRENT_TIMESTAMP)')
        .setParameters({
          maxAttempts: this.maxAttempts,
          lockDurationSeconds: this.lockDurationSeconds,
        })
        .execute();

      return false;
    }

    const result = await this.credentials
      .createQueryBuilder()
      .update(PasswordCredentialEntity)
      .set({
        failedAttempts: 0,
        lockedUntil: null,
        lastUsedAt: () => 'CURRENT_TIMESTAMP',
      })
      .where('id = :id', { id: credential.id })
      .andWhere('disabled_at IS NULL')
      .andWhere('(locked_until IS NULL OR locked_until <= CURRENT_TIMESTAMP)')
      .execute();

    return result.affected === 1;
  }
}
