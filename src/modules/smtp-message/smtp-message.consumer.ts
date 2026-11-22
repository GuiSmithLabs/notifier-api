import { Controller, NotFoundException } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { SMTP_EVENT_PATTERN } from "../../consts.js";
import { PrismaService } from "../../database/prisma.service.js";
import { SmtpConfigurationService } from "../smtp-configuration/smtp-configuration.service.js";

@Controller()
export class SmtpMessageConsumer {
    constructor(
        private readonly prisma: PrismaService,
        private readonly smtpConfigurationService: SmtpConfigurationService,
    ){}

    private async registerAttempt(messageId: string, success: boolean, error?: string ): Promise<void> {
        const messageAttempt = await this.prisma.smtpMessageAttempt.create({
            data: {
                messageId,
                success,
                error
            }
        });

        if(success === false){
            console.log(`[SMTP ERROR]: ${messageId} - ${error}`);
            return;
        }

        const updatedMessage = await this.prisma.smtpMessage.update({
            where: { id: messageId },
            data: { status: 'SENT' }
        });
    }

    @EventPattern(SMTP_EVENT_PATTERN)
    async handleEmailSending(@Payload() data: { id: string }){
        const smtpMessage = await this.prisma.smtpMessage.findUnique({
            where: { id: data.id },
            include: {
                smtpConfiguration: true
            }
        });

        const smtpConfiguration = smtpMessage?.smtpConfiguration;

        if(!smtpMessage){
            await this.registerAttempt(data.id, false, 'Email message not found');
            return;
        }

        if(smtpMessage.status !== 'PENDING'){
            await this.registerAttempt(data.id, false, "Email message is not pending");
            return;
        }

        if(!smtpConfiguration){
            await this.registerAttempt(data.id, false, "Smtp configuration not found for this smtp message");
            return;
        }

        const transporter = await this.smtpConfigurationService.createTransporter(smtpConfiguration.id);
        const isTransporterOk = await this.smtpConfigurationService.checkTransporter(transporter);

        if(isTransporterOk.ok === false){
            await this.registerAttempt(data.id, false, `Transporter error: ${isTransporterOk.error}`);
            return;
        }

        const info = await transporter.sendMail({
            from: `${smtpConfiguration.fromName} <${smtpConfiguration.fromEmail}>`,
            to: smtpMessage.recipient,
            subject: smtpMessage.subject,
            html: smtpMessage.html,
        });

        await this.registerAttempt(data.id, true);
    }
}