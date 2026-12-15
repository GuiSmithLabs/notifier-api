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
import { SmtpMessageService } from "./smtp-message.service.js";
import {
  CreateSmtpMessageDto,
  SmtpMessageAttemptItemListDTO,
  SmtpMessageItemListDTO,
} from "./smtp-message.dto.js";

@ApiTags("SMTP Message")
@Auth(AuthMode.ANY)
@Controller({ version: "1", path: "smtp-message" })
export class SmtpMessageController {
  constructor(private readonly smtpMessageService: SmtpMessageService) {}

  @Post()
  @ApiCreatedResponse({ type: SmtpMessageItemListDTO })
  @ApiNotFoundResponse({ description: "SMTP configuration not found" })
  create(@Body() data: CreateSmtpMessageDto) {
    return this.smtpMessageService.create(data);
  }

  @Get()
  @ApiPaginatedResponse(SmtpMessageItemListDTO)
  findAll(@Query() query: PaginationQueryDto) {
    return this.smtpMessageService.findAll(query);
  }

  @Get(":id")
  @ApiOkResponse({ type: SmtpMessageItemListDTO })
  @ApiNotFoundResponse()
  findOne(@Param("id", ParseUUIDPipe) id: string) {
    return this.smtpMessageService.findOne(id);
  }

  @Get(":id/attempts")
  @ApiPaginatedResponse(SmtpMessageAttemptItemListDTO)
  @ApiNotFoundResponse()
  findAttempts(
    @Param("id", ParseUUIDPipe) id: string,
    @Query() query: PaginationQueryDto,
  ) {
    return this.smtpMessageService.findAttempts(id, query);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  remove(@Param("id", ParseUUIDPipe) id: string) {
    return this.smtpMessageService.remove(id);
  }
}
