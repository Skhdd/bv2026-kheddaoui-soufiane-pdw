import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import { EnvService } from '@common/config';

export const setupSwagger = (
  app: INestApplication,
  envService: EnvService,
): void => {
  if (!envService.swaggerEnabled) {
    return;
  }

  const prefix = envService.isProduction ? '__Host-' : '';

  const config = new DocumentBuilder()
    .setTitle(envService.swaggerTitle)
    .setDescription(envService.swaggerDescription)
    .setVersion(envService.swaggerVersion)
    .addCookieAuth(
      `${prefix}hoos-access`,
      {
        type: 'apiKey',
        in: 'cookie',
        description: 'Short-lived JWT access cookie.',
      },
      'access-cookie',
    )
    .addCookieAuth(
      `${prefix}hoos-refresh`,
      {
        type: 'apiKey',
        in: 'cookie',
        description: 'Opaque rotating refresh-token cookie.',
      },
      'refresh-cookie',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup(envService.swaggerPath, app, document, {
    jsonDocumentUrl: `${envService.swaggerPath}/openapi.json`,
  });
};
