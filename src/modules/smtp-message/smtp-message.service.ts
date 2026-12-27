import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service.js";
import {
  PaginatedResponse,
  PaginationQueryDto,
} from "../../common/dtos/pagination.dto.js";
import {
  paginate,
  paginateOutput,
} from "../../common/utils/pagination.utils.js";
import {
  CreateSmtpMessageDto,
  SmtpMessageAttemptItemListDTO,
  SmtpMessageItemListDTO,
} from "./smtp-message.dto.js";
import { SmtpConfigurationService } from "../smtp-configuration/smtp-configuration.service.js";
import { SMTP_MAX_ATTEMPTS, SMTP_RETRY_INTERVAL_MS } from "../../consts.js";

@Injectable()
export class SmtpMessageService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly smtpConfigurationService: SmtpConfigurationService,
  ) {}

  async create(
    projectId: string,
    data: CreateSmtpMessageDto,
  ): Promise<SmtpMessageItemListDTO> {
    // The configuration must belong to the project, otherwise it is reported as not found
    await this.smtpConfigurationService.findOne(data.configurationId, projectId);

    const { projectId: _projectId, ...messageData } = data;

    // Publishing is the dispatcher's job; it picks the message up once nextAttemptAt arrives
    return this.prisma.smtpMessage.create({
      data: { ...messageData, nextAttemptAt: data.scheduledAt ?? new Date() },
    });
  }

  async findAll(
    projectId: string,
    query: PaginationQueryDto,
  ): Promise<PaginatedResponse<SmtpMessageItemListDTO>> {
    const where = { smtpConfiguration: { projectId } };
    const [messages, total] = await Promise.all([
      this.prisma.smtpMessage.findMany({
        where,
        ...paginate(query),
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.smtpMessage.count({ where }),
    ]);

    return paginateOutput(messages, total, query);
  }

  // projectId is set for project tokens, which only see their own project's messages
  async findOne(id: string, projectId?: string): Promise<SmtpMessageItemListDTO> {
    const message = await this.prisma.smtpMessage.findFirst({
      where: { id, ...(projectId && { smtpConfiguration: { projectId } }) },
    });

    if (!message) {
      throw new NotFoundException();
    }

    return message;
  }

  async findAttempts(
    id: string,
    query: PaginationQueryDto,
    projectId?: string,
  ): Promise<PaginatedResponse<SmtpMessageAttemptItemListDTO>> {
    await this.findOne(id, projectId);

    const where = { messageId: id };
    const [attempts, total] = await Promise.all([
      this.prisma.smtpMessageAttempt.findMany({
        where,
        ...paginate(query),
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.smtpMessageAttempt.count({ where }),
    ]);

    return paginateOutput(attempts, total, query);
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);

    await this.prisma.$transaction([
      this.prisma.smtpMessageAttempt.deleteMany({ where: { messageId: id } }),
      this.prisma.smtpMessage.delete({ where: { id } }),
    ]);
  }

  public async registerAttempt(messageId: string, success: boolean, error?: string): Promise<void> {
    const messageAttempt = await this.prisma.smtpMessageAttempt.create({
      data: {
        messageId,
        success,
        error
      }
    });

    if (success === false) {
      console.log(`[SMTP ERROR]: ${messageId} - ${error}`);
      await this.failIfAttemptsExhausted(messageId);
      return;
    }

    const updatedMessage = await this.prisma.smtpMessage.update({
      where: { id: messageId },
      data: { status: 'SENT' }
    });
  }

  // Until the limit is reached the message stays PENDING and the dispatcher republishes it
  private async failIfAttemptsExhausted(messageId: string): Promise<void> {
    const failedAttempts = await this.prisma.smtpMessageAttempt.count({
      where: { messageId, success: false }
    });

    if (failedAttempts >= SMTP_MAX_ATTEMPTS) {
      await this.prisma.smtpMessage.update({
        where: { id: messageId, status: 'PENDING' },
        data: { status: 'FAILED' }
      });
    }
  }

  async releaseAsFailed(id: string, errorMessage: string): Promise<void> {
    const { count } = await this.prisma.smtpMessage.updateMany({
      where: { id, status: 'PROCESSING' },
      data: { status: 'PENDING', startedProcessingAt: null, nextAttemptAt: new Date(Date.now() + SMTP_RETRY_INTERVAL_MS) }
    });

    if(count > 0){
      await this.registerAttempt(id, false, errorMessage);
    }
  }
}
