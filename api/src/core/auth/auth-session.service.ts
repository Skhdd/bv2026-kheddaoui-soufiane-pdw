import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, IsNull, MoreThan, Repository } from 'typeorm';

import { createUlid } from '@common/database';

import { AuthRefreshTokenEntity, AuthSessionEntity } from './data';
import { CsrfTokenService, OpaqueTokenService } from './security';

@Injectable()
export class AuthSessionService {
  constructor(
    @InjectRepository(AuthSessionEntity)
    private readonly sessions: Repository<AuthSessionEntity>,
    private readonly csrfTokens: CsrfTokenService,
    private readonly opaqueTokens: OpaqueTokenService,
  ) {}

  async create(
    accountId: string,
    expiresAt: Date,
  ): Promise<{ session: AuthSessionEntity; csrfToken: string }> {
    if (Number.isNaN(expiresAt.getTime()) || expiresAt <= new Date()) {
      throw new BadRequestException('Expiration de session invalide');
    }

    const sessionId = createUlid();
    const csrfToken = this.csrfTokens.generate(sessionId);

    const session = this.sessions.create({
      id: sessionId,
      accountId,
      accessVersion: 1,
      csrfTokenHash: this.opaqueTokens.hash(csrfToken),
      expiresAt,
      revokedAt: null,
    });

    const savedSession = await this.sessions.save(session);

    return {
      session: savedSession,
      csrfToken,
    };
  }

  findActiveById(sessionId: string): Promise<AuthSessionEntity | null> {
    return this.sessions.findOne({
      where: {
        id: sessionId,
        revokedAt: IsNull(),
        expiresAt: MoreThan(new Date()),
      },
    });
  }

  private async revokeSession(
    manager: EntityManager,
    sessionId: string,
  ): Promise<void> {
    const now = new Date();

    await manager.getRepository(AuthSessionEntity).update(
      {
        id: sessionId,
        revokedAt: IsNull(),
      },
      {
        revokedAt: now,
        accessVersion: () => 'access_version + 1',
      },
    );

    await manager.getRepository(AuthRefreshTokenEntity).update(
      {
        sessionId,
        revokedAt: IsNull(),
      },
      {
        revokedAt: now,
      },
    );
  }

  async revoke(sessionId: string): Promise<void> {
    await this.sessions.manager.transaction(async (manager) => {
      await this.revokeSession(manager, sessionId);
    });
  }

  async revokeAll(accountId: string): Promise<void> {
    await this.sessions.manager.transaction(async (manager) => {
      const sessions = await manager.getRepository(AuthSessionEntity).find({
        where: {
          accountId,
          revokedAt: IsNull(),
        },
        order: {
          id: 'ASC',
        },
      });

      for (const session of sessions) {
        await this.revokeSession(manager, session.id);
      }
    });
  }
}
