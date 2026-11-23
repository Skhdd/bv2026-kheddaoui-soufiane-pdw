import { Controller, Get } from '@nestjs/common';

import { SkipApiTransform } from '@common/api';

@SkipApiTransform()
@Controller('health')
export class HealthController {
  @Get('live')
  live(): { status: 'ok' } {
    return { status: 'ok' };
  }
}
