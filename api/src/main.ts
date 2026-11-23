import { RequestMethod, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import { Logger } from 'nestjs-pino';

import { setupSwagger, ValidationException } from '@common/api';
import { EnvService } from '@common/config';
import { AppLogger } from '@common/logging';
import { AppModule } from '@root/app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule.register(), {
    bufferLogs: true,
  });

  app.use(cookieParser());
  app.useLogger(app.get(Logger));
  app.flushLogs();
  app.enableShutdownHooks();

  const envService = app.get(EnvService);

  app.setGlobalPrefix(envService.appBaseUrl, {
    exclude: [
      { path: 'health/live', method: RequestMethod.GET },
      { path: 'health/ready', method: RequestMethod.GET },
    ],
  });

  setupSwagger(app, envService);

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      forbidUnknownValues: true,
      exceptionFactory: (errors) =>
        ValidationException.fromClassValidatorErrors(
          errors,
          envService.appHttpPayloadErrorCode,
        ),
    }),
  );

  await app.listen(envService.appPort);

  const appLogger = await app.resolve(AppLogger);
  appLogger.setContext('Bootstrap');
  appLogger.application({
    event: 'application.started',
    port: envService.appPort,
  });
}

void bootstrap();
