import { Controller, Get, Post, Body, Param, Delete, Query, ParseUUIDPipe, HttpCode, HttpStatus, Put } from '@nestjs/common';
import { TokenService } from './token.service.js';
import { ApiCreatedResponse, ApiNoContentResponse, ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CreatedTokenResponseDto, TokenResponseDto, TokenUpdateDto } from './token.dto.js';
import { ApiPaginatedResponse } from '../../common/decorators/api-paginated-response.decorator.js';
import { PaginationQueryDto } from '../../common/dtos/pagination.dto.js';
import { Auth } from "../../common/decorators/auth.decorator.js";
import { AuthMode } from "../../common/guards/auth-mode.js";

@ApiTags('tokens')
@Auth(AuthMode.ADMIN)
@Controller({ version: "1", path: "projects/:projectId/tokens" })
export class TokenController {
  constructor(private readonly tokenService: TokenService) {}

  @Post()
  @ApiCreatedResponse({ type: CreatedTokenResponseDto })
  create(@Param('projectId', ParseUUIDPipe) projectId: string) {
    return this.tokenService.create(projectId);
  }

  @Get()
  @ApiPaginatedResponse(TokenResponseDto)
  findAll(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Query() query: PaginationQueryDto
  ) {
    return this.tokenService.findAll(projectId, query);
  }

  @Get(':id')
  @ApiOkResponse({ type: TokenResponseDto })
  @ApiNotFoundResponse()
  findOne(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) id: string
  ) {
    return this.tokenService.findOne(projectId, id);
  }

  @Put(':id')
  @ApiOkResponse({ type: TokenResponseDto })
  @ApiNotFoundResponse()
  update(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: TokenUpdateDto,
  ) {
    return this.tokenService.update(projectId, id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  remove(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) id: string
  ) {
    return this.tokenService.remove(projectId,id);
  }
}
