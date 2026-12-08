import { Controller, Get, Header, HttpStatus, Req } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';

import {
  ApiCodeResponse,
  ApiEnvelopeResponse,
  ApiErrorEnvelopeResponse,
  ApiException,
  ApiSuccessCode,
} from '@common/api';
import type { AuthenticatedRequest } from '@core/auth/auth-access.guard';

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
  async me(@Req() request: AuthenticatedRequest): Promise<AccountResponseDto> {
    if (!request.auth) {
      throw new ApiException({
        statusCode: HttpStatus.UNAUTHORIZED,
        code: ApiCodeResponse.AuthUnauthorized,
      });
    }

    const account = await this.accountService.findById(request.auth.accountId);

    return AccountResponseDto.fromEntity(account);
  }
}
