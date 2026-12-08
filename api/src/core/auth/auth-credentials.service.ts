import { HttpStatus, Injectable } from '@nestjs/common';
import { DataSource, QueryFailedError } from 'typeorm';

import { ApiCodeResponse, ApiException } from '@common/api';
import { AccountEntity, AccountStatus } from '@core/account/data';

import { AuthIdentifierService } from './auth-identifier.service';
import { AuthRefreshTokenService } from './auth-refresh-token.service';
import { AuthSessionService } from './auth-session.service';
import {
  AuthIdentifierEntity,
  AuthIdentifierType,
  PasswordCredentialEntity,
} from './data';
import { PasswordCredentialService } from './password-credential.service';
import {
  PasswordHasherService,
  PasswordPolicyService,
  TokenCryptoService,
} from './security';

@Injectable()
export class AuthCredentialsService {
  constructor(
    private readonly database: DataSource,
    private readonly identifiers: AuthIdentifierService,
    private readonly credentials: PasswordCredentialService,
    private readonly sessions: AuthSessionService,
    private readonly refreshTokens: AuthRefreshTokenService,
    private readonly policy: PasswordPolicyService,
    private readonly hasher: PasswordHasherService,
    private readonly tokens: TokenCryptoService,
  ) {}

  async register(
    email: string,
    password: string,
  ): Promise<{
    accountId: string;
    email: string;
    status: AccountStatus;
    emailVerified: boolean;
    createdAt: string;
  }> {
    const normalizedEmail = email.trim().toLowerCase();

    if (this.policy.validate(password).length > 0) {
      throw new ApiException({
        statusCode: HttpStatus.BAD_REQUEST,
        code: ApiCodeResponse.AuthPasswordPolicyInvalid,
      });
    }

    const existing = await this.identifiers.findByEmail(normalizedEmail);

    if (existing) {
      throw new ApiException({
        statusCode: HttpStatus.CONFLICT,
        code: ApiCodeResponse.AuthEmailAlreadyUsed,
      });
    }

    const passwordHash = await this.hasher.hash(password);

    try {
      return await this.database.transaction(async (manager) => {
        const account = manager.create(AccountEntity, {
          status: AccountStatus.Active,
          anonymizedAt: null,
        });

        await manager.save(account);

        const identifier = manager.create(AuthIdentifierEntity, {
          accountId: account.id,
          type: AuthIdentifierType.Email,
          value: normalizedEmail,
          verifiedAt: null,
          isPrimary: true,
        });

        await manager.save(identifier);

        const credential = manager.create(PasswordCredentialEntity, {
          accountId: account.id,
          passwordHash,
          hashVersion: 1,
          failedAttempts: 0,
          lockedUntil: null,
          disabledAt: null,
          lastUsedAt: null,
          changedAt: new Date(),
        });

        await manager.save(credential);

        return {
          accountId: account.id,
          email: normalizedEmail,
          status: account.status,
          emailVerified: false,
          createdAt: account.createdAt.toISOString(),
        };
      });
    } catch (error: unknown) {
      const databaseError: unknown =
        error instanceof QueryFailedError ? error.driverError : null;

      if (
        typeof databaseError === 'object' &&
        databaseError !== null &&
        'code' in databaseError &&
        databaseError.code === '23505'
      ) {
        throw new ApiException({
          statusCode: HttpStatus.CONFLICT,
          code: ApiCodeResponse.AuthEmailAlreadyUsed,
        });
      }

      throw error;
    }
  }

  private invalidCredentials(): ApiException {
    return new ApiException({
      statusCode: HttpStatus.UNAUTHORIZED,
      code: ApiCodeResponse.AuthInvalidCredentials,
    });
  }

  async login(
    email: string,
    password: string,
  ): Promise<{
    accountId: string;
    email: string;
    accessToken: string;
    refreshToken: string;
    csrfToken: string;
    refreshExpiresAt: Date;
  }> {
    const identifier = await this.identifiers.findByEmail(email);

    if (!identifier) {
      throw this.invalidCredentials();
    }

    const valid = await this.credentials.verify(identifier.accountId, password);

    if (!valid) {
      throw this.invalidCredentials();
    }

    const account = await this.database.getRepository(AccountEntity).findOne({
      where: {
        id: identifier.accountId,
        status: AccountStatus.Active,
      },
    });

    if (!account) {
      throw this.invalidCredentials();
    }

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const { session, csrfToken } = await this.sessions.create(
      account.id,
      expiresAt,
    );

    try {
      const refreshToken = await this.refreshTokens.issueInitial(
        session.id,
        expiresAt,
      );

      const accessToken = this.tokens.signAccessToken({
        accountId: account.id,
        sessionId: session.id,
        accessVersion: session.accessVersion,
      });

      return {
        accountId: account.id,
        email: identifier.value,
        accessToken,
        refreshToken,
        csrfToken,
        refreshExpiresAt: expiresAt,
      };
    } catch (error: unknown) {
      await this.sessions.revoke(session.id);
      throw error;
    }
  }
}
