import { Controller, Get, Post, Body, Patch, Param, Query, ParseUUIDPipe, HttpCode, HttpStatus } from '@nestjs/common';
import { SmtpConfigurationService } from './smtp-configuration.service.js';
import { CreateSmtpConfigurationDTO, SmtpConfigurationListItemDTO, SmtpConfigurationTestListItemDTO, UpdateSmtpConfigurationDto } from './smtp-configuration.dto.js';
import { ApiNoContentResponse, ApiNotFoundResponse, ApiOkResponse, ApiResponse, ApiTags, ApiUnprocessableEntityResponse } from '@nestjs/swagger';
import { Auth } from "../../common/decorators/auth.decorator.js";
import { AuthMode } from "../../common/guards/auth-mode.js";
import { ApiPaginatedResponse } from '../../common/decorators/api-paginated-response.decorator.js';
import { PaginationQueryDto } from '../../common/dtos/pagination.dto.js';

@ApiTags("SMTP Configuration")
@Auth(AuthMode.ADMIN)
@Controller({ version: '1', path: 'smtp-configuration'})
export class SmtpConfigurationController {
  constructor(private readonly smtpConfigurationService: SmtpConfigurationService) {}

  @Post()
  @ApiResponse({ type: SmtpConfigurationListItemDTO })
  create(@Body() data: CreateSmtpConfigurationDTO) {
    return this.smtpConfigurationService.create(data);
  }

  @Get(':id/verify')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  @ApiUnprocessableEntityResponse()
  verify(@Param('id', ParseUUIDPipe) id: string) {
    return this.smtpConfigurationService.verifyTransporter(id);
  }

  @Get(':id/tests')
  @ApiPaginatedResponse(SmtpConfigurationTestListItemDTO)
  findTests(@Param('id', ParseUUIDPipe) id: string, @Query() query: PaginationQueryDto) {
    return this.smtpConfigurationService.findTests(id, query);
  }

  @Get()
  @ApiPaginatedResponse(SmtpConfigurationListItemDTO)
  findAll(@Query() query: PaginationQueryDto) {
    return this.smtpConfigurationService.findAll(query);
  }

  @Get(':id')
  @ApiOkResponse({ type: SmtpConfigurationListItemDTO})
  @ApiNotFoundResponse()
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.smtpConfigurationService.findOne(id);
  }

  @Patch(':id')
  @ApiOkResponse({ type: SmtpConfigurationListItemDTO })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() data: UpdateSmtpConfigurationDto) {
    return this.smtpConfigurationService.update(id, data);
  }
}
