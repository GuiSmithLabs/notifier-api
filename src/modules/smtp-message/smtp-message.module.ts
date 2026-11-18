import { Module } from "@nestjs/common";
import { SmtpMessageService } from "./smtp-message.service.js";
import { SmtpMessageController } from "./smtp-message.controller.js";

@Module({
  controllers: [SmtpMessageController],
  providers: [SmtpMessageService],
})
export class SmtpMessageModule {}
