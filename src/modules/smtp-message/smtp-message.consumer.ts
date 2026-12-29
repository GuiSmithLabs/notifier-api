import { Controller, NotFoundException } from "@nestjs/common";
import { EventPattern, Payload } from "@nestjs/microservices";
import { SMTP_CONNECTION_TIMEOUT_MS, SMTP_EVENT_PATTERN, SMTP_GREETING_TIMEOUT_MS, SMTP_MAX_ATTEMPTS, SMTP_RETRY_INTERVAL_MS, SMTP_SEND_TIMEOUT_MS, SMTP_SOCKET_TIMEOUT_MS } from "../../consts.js";
import { PrismaService } from "../../database/prisma.service.js";
import { SmtpConfigurationService } from "../smtp-configuration/smtp-configuration.service.js";
import { SmtpMessageService } from "./smtp-message.service.js";
import { SmtpMessageStatus } from "../../generated/prisma/enums.js";

@Controller()
export class SmtpMessageConsumer {
    constructor(
        private readonly prisma: PrismaService,
        private readonly smtpConfigurationService: SmtpConfigurationService,
        private readonly smtpMessageService: SmtpMessageService,
    ){}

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
            console.log(`[SMTP ERROR]: ${data.id} - Email message not found`);
            return;
        }

        if(smtpMessage.status !== 'PENDING'){
            // Duplicate delivery of a message already SENT/FAILED: nothing to send or record
            return;
        }

        if(!smtpConfiguration){
            await this.smtpMessageService.registerAttempt(data.id, false, "Smtp configuration not found for this smtp message");
            return;
        }

        try {
            // Set message status to 'processing'
            const { count } = await this.prisma.smtpMessage.updateMany({
                where: { id: smtpMessage.id, status: 'PENDING' },
                data: { status: 'PROCESSING', startedProcessingAt: new Date() }
            });

            if (count === 0){
                return;
            }

            const transporter = await this.smtpConfigurationService.createTransporter(smtpConfiguration.id, SMTP_CONNECTION_TIMEOUT_MS, SMTP_SOCKET_TIMEOUT_MS, SMTP_GREETING_TIMEOUT_MS);

            await transporter.sendMail({
                from: `${smtpConfiguration.fromName} <${smtpConfiguration.fromEmail}>`,
                to: smtpMessage.recipient,
                subject: smtpMessage.subject,
                html: smtpMessage.html,
                signal: AbortSignal.timeout(SMTP_SEND_TIMEOUT_MS)
            });

        } catch (error) {
            // Unexpected errors must count as attempts, otherwise the retry limit would never be reached
            const errorMessage = `Send error: ${error instanceof Error ? error.message : String(error)}`;
            await this.smtpMessageService.releaseAsFailed(data.id, errorMessage);
            return;
        }

        await this.smtpMessageService.registerAttempt(data.id, true);
    }
}
