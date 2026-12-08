import { Controller, Get, Header, HttpStatus } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';

import {
  ApiCodeResponse,
  ApiEnvelopeResponse,
  ApiErrorEnvelopeResponse,
  ApiSuccessCode,
} from '@common/api';
import { CurrentAuth } from '@core/auth/current-auth.decorator';
import type { AccessTokenClaims } from '@core/auth/security/token-crypto.service';

import { AccountService } from './account.service';
import { AccountResponseDto } from './dto';

@ApiTags('Account')
@Controller('account')
export class AccountController {
  constructor(private readonly accountService: AccountService) {}

  @Get('me')
  @Header('Cache-Control', 'no-store')
  @ApiCookieAuth('access-cookie')
  @ApiSuccessCode(ApiCodeResponse.AccountMeSuccess)
  @ApiEnvelopeResponse(AccountResponseDto, {
    code: ApiCodeResponse.AccountMeSuccess,
  })
  @ApiErrorEnvelopeResponse({
    status: HttpStatus.UNAUTHORIZED,
    code: ApiCodeResponse.AuthUnauthorized,
  })
  @ApiErrorEnvelopeResponse({
    status: HttpStatus.NOT_FOUND,
    code: ApiCodeResponse.AccountNotFound,
  })
  async me(
    @CurrentAuth() auth: AccessTokenClaims,
  ): Promise<AccountResponseDto> {
    const account = await this.accountService.findById(auth.accountId);

    return AccountResponseDto.fromEntity(account);
  }
}
