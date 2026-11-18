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

@Injectable()
export class SmtpMessageService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateSmtpMessageDto): Promise<SmtpMessageItemListDTO> {
    const configuration = await this.prisma.smtpConfiguration.findUnique({
      where: { id: data.configurationId },
      select: { id: true },
    });

    if (!configuration) {
      throw new NotFoundException("SMTP configuration not found");
    }

    return this.prisma.smtpMessage.create({
      data,
    });
  }

  async findAll(
    query: PaginationQueryDto,
  ): Promise<PaginatedResponse<SmtpMessageItemListDTO>> {
    const [messages, total] = await Promise.all([
      this.prisma.smtpMessage.findMany({
        ...paginate(query),
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.smtpMessage.count(),
    ]);

    return paginateOutput(messages, total, query);
  }

  async findOne(id: string): Promise<SmtpMessageItemListDTO> {
    const message = await this.prisma.smtpMessage.findUnique({ where: { id } });

    if (!message) {
      throw new NotFoundException();
    }

    return message;
  }

  async findAttempts(
    id: string,
    query: PaginationQueryDto,
  ): Promise<PaginatedResponse<SmtpMessageAttemptItemListDTO>> {
    await this.findOne(id);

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
}
