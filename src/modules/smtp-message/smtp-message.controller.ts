import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from "@nestjs/common";
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from "@nestjs/swagger";
import { Auth } from "../../common/decorators/auth.decorator.js";
import { AuthMode } from "../../common/guards/auth-mode.js";
import { ApiPaginatedResponse } from "../../common/decorators/api-paginated-response.decorator.js";
import { PaginationQueryDto } from "../../common/dtos/pagination.dto.js";
import { TokenProjectId } from "../../common/decorators/project-id.decorator.js";
import { resolveProjectId } from "../../common/utils/project-scope.utils.js";
import { SmtpMessageService } from "./smtp-message.service.js";
import {
  CreateSmtpMessageDto,
  SmtpMessageAttemptItemListDTO,
  SmtpMessageItemListDTO,
  SmtpMessageQueryDto,
} from "./smtp-message.dto.js";

@ApiTags("SMTP Message")
@Auth(AuthMode.ANY)
@Controller({ version: "1", path: "smtp-message" })
export class SmtpMessageController {
  constructor(private readonly smtpMessageService: SmtpMessageService) {}

  @Post()
  @ApiCreatedResponse({ type: SmtpMessageItemListDTO })
  @ApiNotFoundResponse({ description: "SMTP configuration not found" })
  create(
    @Body() data: CreateSmtpMessageDto,
    @TokenProjectId() tokenProjectId?: string,
  ) {
    return this.smtpMessageService.create(
      resolveProjectId(tokenProjectId, data.projectId),
      data,
    );
  }

  @Get()
  @ApiPaginatedResponse(SmtpMessageItemListDTO)
  findAll(
    @Query() query: SmtpMessageQueryDto,
    @TokenProjectId() tokenProjectId?: string,
  ) {
    const { projectId, ...pagination } = query;

    return this.smtpMessageService.findAll(
      resolveProjectId(tokenProjectId, projectId),
      pagination,
    );
  }

  @Get(":id")
  @ApiOkResponse({ type: SmtpMessageItemListDTO })
  @ApiNotFoundResponse()
  findOne(
    @Param("id", ParseUUIDPipe) id: string,
    @TokenProjectId() tokenProjectId?: string,
  ) {
    return this.smtpMessageService.findOne(id, tokenProjectId);
  }

  @Get(":id/attempts")
  @ApiPaginatedResponse(SmtpMessageAttemptItemListDTO)
  @ApiNotFoundResponse()
  findAttempts(
    @Param("id", ParseUUIDPipe) id: string,
    @Query() query: PaginationQueryDto,
    @TokenProjectId() tokenProjectId?: string,
  ) {
    return this.smtpMessageService.findAttempts(id, query, tokenProjectId);
  }

  @Delete(":id")
  @Auth(AuthMode.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  remove(@Param("id", ParseUUIDPipe) id: string) {
    return this.smtpMessageService.remove(id);
  }
}
