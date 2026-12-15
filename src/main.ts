import { ValidationPipe, VersioningType } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { AppModule } from "./app.module.js";
import { MicroserviceOptions, Transport } from "@nestjs/microservices";
import { JWT_AUTH, PROJECT_TOKEN_AUTH } from "./common/guards/auth-mode.js";
import { EMAIL_QUEUE } from "./consts.js";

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
    },JWT_AUTH)
    .addBearerAuth({
      type: 'http',
      scheme: 'bearer',
      name: "Authorization",
      in: "header",
    },PROJECT_TOKEN_AUTH)
    .build();

  SwaggerModule.setup(
    "api",
    app,
    () => SwaggerModule.createDocument(app, swaggerConfig),
    { swaggerOptions: { tagsSorter: "alpha" } },
  );

  // Habilitando microserviços
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.RMQ,
    options: {
      urls: [process.env.RABBITMQ_URL!],
      queue: EMAIL_QUEUE,
      queueOptions: { durable: true },
    }
  });

  await app.startAllMicroservices();

  await app.listen(app.get(ConfigService).getOrThrow<number>("PORT"));
}
await bootstrap();
