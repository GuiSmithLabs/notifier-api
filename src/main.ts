import { ValidationPipe, VersioningType } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { AppModule } from "./app.module.js";
import { UserService } from "./modules/user/user.service.js";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableVersioning({ type: VersioningType.URI });
  app.enableShutdownHooks();

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  const swaggerConfig = new DocumentBuilder()
    .setTitle("Notifier API")
    .setDescription("API desenvolvida por Guilherme Smith - @GuiSmith")
    .setVersion("1")
    .addBearerAuth({
      type: 'http',
      scheme: 'bearer',
      bearerFormat: "JWT",
      name: "Authorization",
      in: "header",
    },'jwt')
    .build();
    
  SwaggerModule.setup("api", app, () =>
    SwaggerModule.createDocument(app, swaggerConfig),
  );

  await app.listen(app.get(ConfigService).getOrThrow<number>("PORT"));
}
await bootstrap();
