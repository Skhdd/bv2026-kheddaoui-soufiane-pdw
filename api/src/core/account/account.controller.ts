import { Controller, Get, HttpStatus, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';

import {
  ApiCodeResponse,
  ApiEnvelopeResponse,
  ApiErrorEnvelopeResponse,
} from '@common/api';
import { ParseUlidPipe } from '@common/database';

import { AccountService } from './account.service';
import { AccountResponseDto } from './dto';

@ApiTags('accounts')
@Controller('accounts')
export class AccountController {
  constructor(private readonly accountService: AccountService) {}

  @Post()
  @ApiOperation({ summary: 'Créer un compte' })
  @ApiEnvelopeResponse(AccountResponseDto, {
    status: HttpStatus.CREATED,
    code: ApiCodeResponse.CommonSuccess,
    description: 'Compte créé',
  })
  async create(): Promise<AccountResponseDto> {
    const account = await this.accountService.create();

    return AccountResponseDto.fromEntity(account);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Récupérer un compte' })
  @ApiParam({
    name: 'id',
    description: 'Identifiant ULID du compte',
  })
  @ApiEnvelopeResponse(AccountResponseDto, {
    status: HttpStatus.OK,
    code: ApiCodeResponse.CommonSuccess,
    description: 'Compte trouvé',
  })
  @ApiErrorEnvelopeResponse({
    status: HttpStatus.BAD_REQUEST,
    code: ApiCodeResponse.CommonError,
    description: 'Identifiant invalide',
  })
  @ApiErrorEnvelopeResponse({
    status: HttpStatus.NOT_FOUND,
    code: ApiCodeResponse.CommonError,
    description: 'Compte introuvable',
  })
  async findOne(
    @Param('id', ParseUlidPipe) id: string,
  ): Promise<AccountResponseDto> {
    const account = await this.accountService.findById(id);

    return AccountResponseDto.fromEntity(account);
  }
}
