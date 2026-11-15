import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { LoginDTO } from '../auth/auth.dto.js';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('authentication')
@Controller({ version: '1', path: 'auth' })
export class AuthController {
    constructor(private readonly authService: AuthService) { }

    @Post('login')
    login(@Body() data: LoginDTO) {
        return this.authService.login(data);
    }
}
