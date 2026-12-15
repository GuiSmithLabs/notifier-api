import { Controller, Get, Post, Body, Patch, Param, Query } from '@nestjs/common';
import { UserService } from './user.service.js';
import { CreateUserDTO, UpdateUserDTO, UserListItemDTO } from './user.dto.js';
import { ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { ApiPaginatedResponse } from '../../common/decorators/api-paginated-response.decorator.js';
import { PaginationQueryDto } from '../../common/dtos/pagination.dto.js';
import { Auth } from "../../common/decorators/auth.decorator.js";
import { AuthMode } from "../../common/guards/auth-mode.js";

@ApiTags('users')
@Auth(AuthMode.ADMIN)
@Controller({ version: '1', path: 'user' })
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post()
  create(@Body() createUserDto: CreateUserDTO) {
    return this.userService.create(createUserDto);
  }

  @Get()
  @ApiPaginatedResponse(UserListItemDTO)
  findAll(@Query() query: PaginationQueryDto) {
    return this.userService.findAll(query);
  }

  @Get(':id')
  @ApiOkResponse({ type: UserListItemDTO })
  @ApiNotFoundResponse()
  findOne(@Param('id') id: string) {
    return this.userService.findOne(id);
  }

  @Patch(':id')
  @ApiOkResponse({ type: UserListItemDTO })
  @ApiNotFoundResponse()
  update(@Param('id') id: string, @Body() data: UpdateUserDTO) {
    return this.userService.update(id, data);
  }
}
