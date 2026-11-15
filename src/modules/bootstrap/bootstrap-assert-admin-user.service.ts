import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { UserService } from '../user/user.service.js';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service.js';

@Injectable()
export class BootstrapService implements OnApplicationBootstrap {
    constructor(
        private readonly userService: UserService,
        private readonly configService: ConfigService,
    ) {}

    // Checks if an user exists, if not, creates one
    async onApplicationBootstrap(): Promise<boolean> {
        const name = this.configService.get('USER_NAME');
        const email = this.configService.get('USER_EMAIL');
        const password = this.configService.get('USER_PASSWORD');

        const logPrefix = '[ADMIN USER]';

        const existingUser = await this.userService.findByEmail(email);
        if(existingUser){
            console.log(`${logPrefix}: Admin user already exists`);
            return true;
        }

        const newUser = await this.userService.create({ name, email, password });

        console.log(`${logPrefix} Admin user created with name '${name}'`);
        return true;
    }
}
