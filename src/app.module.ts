import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { envValidationSchema } from "./config/env.validation.js";
import { PrismaModule } from "./database/prisma.module.js";
import { HealthModule } from "./modules/health/health.module.js";
import { ProjectModule } from "./modules/project/project.module.js";
import { TokenModule } from './modules/token/token.module.js';
import { UserModule } from './modules/user/user.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { JwtStrategy } from "./modules/auth/jwt.strategy.js";
import { ProjectTokenStrategy } from "./modules/auth/project-token.strategy.js";
import { PassportModule } from "@nestjs/passport";
import { BootstrapModule } from './modules/bootstrap/bootstrap.module.js';
import { SmtpConfigurationModule } from './modules/smtp-configuration/smtp-configuration.module.js';
import { SmtpMessageModule } from './modules/smtp-message/smtp-message.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      expandVariables: true,
      validationSchema: envValidationSchema,
    }),
    PrismaModule,
    HealthModule,
    ProjectModule,
    TokenModule,
    UserModule,
    AuthModule,
    PassportModule,
    BootstrapModule,
    SmtpConfigurationModule,
    SmtpMessageModule,
  ],
  providers: [JwtStrategy, ProjectTokenStrategy],
  exports: [PassportModule],
})
export class AppModule {}
