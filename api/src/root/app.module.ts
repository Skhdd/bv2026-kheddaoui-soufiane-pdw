import { DynamicModule, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

import { ApiModule } from '@common/api';
import { AppConfigModule } from '@common/config';
import { DatabaseModule } from '@common/database';
import { ApplicationLifecycleLogger, LoggingModule } from '@common/logging';

import { AccountModule } from '@core/account';
import { AuthModule } from '@core/auth';
import { HealthModule } from '@core/health';

import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({})
export class AppModule {
  static register(): DynamicModule {
    return {
      module: AppModule,
      imports: [
        AppConfigModule.register(),
        LoggingModule,
        ApiModule,
        DatabaseModule,
        ThrottlerModule.forRoot([
          {
            name: 'global',
            ttl: 60_000,
            limit: 100,
          },
        ]),
        HealthModule,
        AccountModule,
        AuthModule,
      ],
      controllers: [AppController],
      providers: [
        AppService,
        ApplicationLifecycleLogger,
        {
          provide: APP_GUARD,
          useClass: ThrottlerGuard,
        },
      ],
    };
  }
}
