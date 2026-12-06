import { Module } from "@nestjs/common";
import { SmtpMessageService } from "./smtp-message.service.js";
import { SmtpMessageController } from "./smtp-message.controller.js";
import { ClientsModule, Transport } from "@nestjs/microservices";
import { EMAIL_QUEUE, EMAIL_SERVICE } from "../../consts.js";
import { SmtpMessageConsumer } from "./smtp-message.consumer.js";
import { SmtpMessageDispatcher } from "./smtp-message.dispatcher.js";
import { SmtpConfigurationModule } from "../smtp-configuration/smtp-configuration.module.js";

@Module({
  imports: [
    SmtpConfigurationModule,
    ClientsModule.register([{
      name: EMAIL_SERVICE,
      transport: Transport.RMQ,
      options: {
        urls: [process.env.RABBITMQ_URL!],
        queue: EMAIL_QUEUE,
        queueOptions: { durable: true },
      }
    }])
  ],
  controllers: [SmtpMessageController,SmtpMessageConsumer],
  providers: [SmtpMessageService, SmtpMessageDispatcher],
})
export class SmtpMessageModule {}
