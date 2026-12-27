import { Inject, Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { lastValueFrom } from "rxjs";
import { EMAIL_SERVICE, SMTP_DISPATCH_BATCH_SIZE, SMTP_DISPATCH_INTERVAL_MS, SMTP_EVENT_PATTERN, SMTP_PROCESSING_TIMEOUT_MS, SMTP_RETRY_INTERVAL_MS } from "../../consts.js";
import { PrismaService } from "../../database/prisma.service.js";
import { SmtpMessageService } from "./smtp-message.service.js";

@Injectable()
export class SmtpMessageDispatcher implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(SmtpMessageDispatcher.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly smtpMessageService: SmtpMessageService,
    @Inject(EMAIL_SERVICE) private readonly client: ClientProxy,
  ) {}

  onApplicationBootstrap(): void {
    this.timer = setInterval(() => void this.tick(), SMTP_DISPATCH_INTERVAL_MS);
  }

  onApplicationShutdown(): void {
    clearInterval(this.timer);
  }

  async tick(): Promise<void> {
    // Skip when the previous tick is still running, so ticks never overlap
    if (this.running) {
      return;
    }

    this.running = true;

    try {
      // Releases messages being processed for too long
      const cutoff = new Date(Date.now() - SMTP_PROCESSING_TIMEOUT_MS);
      const processingMessages = await this.prisma.smtpMessage.findMany({
        where: { status: 'PROCESSING', startedProcessingAt: { lte: cutoff } }
      });

      for (const message of processingMessages) {
        await this.smtpMessageService.releaseAsFailed(message.id, `Message took too long to be processed`);
      }

      // Pending messages
      const due = await this.prisma.smtpMessage.findMany({
        where: { status: "PENDING", nextAttemptAt: { lte: new Date() } },
        orderBy: { nextAttemptAt: "asc" },
        take: SMTP_DISPATCH_BATCH_SIZE,
        select: { id: true, nextAttemptAt: true },
      });

      for (const message of due) {
        await this.dispatch(message.id, message.nextAttemptAt);
      }
    } catch (error) {
      this.logger.error(`Dispatch tick failed: ${String(error)}`);
    } finally {
      this.running = false;
    }
  }

  private async dispatch(id: string, nextAttemptAt: Date): Promise<void> {
    // Claim: push nextAttemptAt forward only if nobody else did it first. The
    // pushed date also acts as the retry delay if the consumer never answers.
    const claimed = await this.prisma.smtpMessage.updateMany({
      where: { id, status: "PENDING", nextAttemptAt },
      data: { nextAttemptAt: new Date(Date.now() + SMTP_RETRY_INTERVAL_MS) },
    });

    if (claimed.count === 0) {
      return;
    }

    try {
      await lastValueFrom(this.client.emit(SMTP_EVENT_PATTERN, { id }), {
        defaultValue: undefined,
      });
    } catch (error) {
      this.logger.error(`Failed to publish message ${id}: ${String(error)}`);
      // Release the claim so the next tick tries to publish again
      await this.prisma.smtpMessage.updateMany({
        where: { id, status: "PENDING" },
        data: { nextAttemptAt },
      });
    }
  }
}
