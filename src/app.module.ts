import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { envValidationSchema } from "./config/env.validation.js";
import { PrismaModule } from "./database/prisma.module.js";
import { HealthModule } from "./modules/health/health.module.js";
import { ProjectModule } from "./modules/project/project.module.js";
import { TokenModule } from './modules/token/token.module.js';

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
  ],
})
export class AppModule {}
