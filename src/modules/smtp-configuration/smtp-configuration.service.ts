import { Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { CreateSmtpConfigurationDTO, SmtpConfigurationListItemDTO, SmtpConfigurationTestListItemDTO, UpdateSmtpConfigurationDto } from './smtp-configuration.dto.js';
import { EncryptionService } from '../../common/services/encryption.service.js';
import { PrismaService } from '../../database/prisma.service.js';
import { PaginatedResponse, PaginationQueryDto } from '../../common/dtos/pagination.dto.js';
import { paginate, paginateOutput } from '../../common/utils/pagination.utils.js';
import nodemailer, { Transporter } from 'nodemailer';
import { SMTP_TEST_CONNECTION_TIMEOUT_MS, SMTP_TEST_GREETING_TIMEOUT_MS, SMTP_TEST_SOCKET_TIMEOUT_MS } from '../../consts.js';

@Injectable()
export class SmtpConfigurationService {

  constructor(
    private readonly encryptionService: EncryptionService,
    private readonly prisma: PrismaService,
  ) { }

  private readonly select = {
    id: true,
    name: true,
    fromName: true,
    fromEmail: true,
    active: true,
    projectId: true,
    description: true,
    host: true,
    port: true,
    username: true,
    createdAt: true,
    updatedAt: true,
  };

  async create(data: CreateSmtpConfigurationDTO): Promise<SmtpConfigurationListItemDTO> {
    const { password, ...smtpData } = data;
    const encryptedPassword = this.encryptionService.encrypt(password);

    const smtpConfiguration = await this.prisma.smtpConfiguration.create({
      data: { ...smtpData, encryptedPassword },
      select: this.select
    });

    return smtpConfiguration;

  }

  async findAll(query: PaginationQueryDto): Promise<PaginatedResponse<SmtpConfigurationListItemDTO>> {
    const [smtpConfigurations, total] = await Promise.all([
      this.prisma.smtpConfiguration.findMany({
        ...paginate(query),
        orderBy: { createdAt: 'desc' },
        select: this.select,
      }),
      this.prisma.smtpConfiguration.count()
    ]);

    return paginateOutput(smtpConfigurations, total, query);
  }

  async findTests(id: string, query: PaginationQueryDto): Promise<PaginatedResponse<SmtpConfigurationTestListItemDTO>> {
    const smtpConfiguration = await this.findOne(id);

    const [tests, total] = await Promise.all([
      this.prisma.smtpConfigurationTest.findMany({
        where: { smtpConfigurationId: id },
        ...paginate(query),
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.smtpConfigurationTest.count({
        where: { smtpConfigurationId: id }
      })
    ]);

    return paginateOutput(tests, total, query);
  }

  async findOne(id: string, projectId?: string): Promise<SmtpConfigurationListItemDTO> {
    const smtpCOnfiguration = await this.prisma.smtpConfiguration.findUnique({
      where: { id, ...(projectId && { projectId }) },
      select: this.select,
    });

    if (!smtpCOnfiguration) {
      throw new NotFoundException();
    }

    return smtpCOnfiguration;
  }

  async update(id: string, data: UpdateSmtpConfigurationDto) {

    await this.findOne(id);

    const { password, ...smtpData } = data;

    const updateData: UpdateSmtpConfigurationDto & { encryptedPassword?: string } = { ...smtpData };

    if (password) {
      updateData.encryptedPassword = this.encryptionService.encrypt(password);
    }

    return await this.prisma.smtpConfiguration.update({
      where: { id },
      data: updateData,
      select: this.select,
    });
  }

  async createTransporter(id: string, smtpConnectionTimeoutMS: number, smtpSocketTimeoutMS: number, smtpGreetingTimeout: number): Promise<Transporter> {
    const smtpConfiguration = await this.prisma.smtpConfiguration.findUnique({ where: { id }});

    if (!smtpConfiguration) {
      throw new NotFoundException();
    }

    const { host, port, username, encryptedPassword } = smtpConfiguration;

    const password = this.encryptionService.decrypt(encryptedPassword);

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: (Number(port) === 465),
      connectionTimeout: smtpConnectionTimeoutMS,
      socketTimeout: smtpSocketTimeoutMS,
      greetingTimeout: smtpGreetingTimeout,
      auth: {
        type: 'login',
        user: username,
        pass: password,
      }
    });

    return transporter;
  }

  async verifyTransporter(id: string) {
    const transporter = await this.createTransporter(id, SMTP_TEST_CONNECTION_TIMEOUT_MS,SMTP_TEST_SOCKET_TIMEOUT_MS, SMTP_TEST_GREETING_TIMEOUT_MS);
    const { ok, error } = await this.checkTransporter(transporter);

    await this.prisma.smtpConfigurationTest.create({
      data: {
        smtpConfigurationId: id,
        success: ok,
        error,
      }
    });

    if(ok === false) {
      throw new UnprocessableEntityException(`SMTP Configuration error: ${error}`);
    }
  }

  async checkTransporter(transporter: Transporter): Promise<{ ok: boolean, error: string | null }> {
    try {
      await transporter.verify();
      return {
        ok: true,
        error: null
      };
    } catch(err: any) {
      return {
        ok: false,
        error: err.message
      };
    }
  }
}
