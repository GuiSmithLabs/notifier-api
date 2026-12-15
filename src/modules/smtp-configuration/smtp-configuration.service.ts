import { ConflictException, Injectable, InternalServerErrorException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { CreateSmtpConfigurationDTO, SmtpConfigurationListItemDTO, UpdateSmtpConfigurationDto } from './smtp-configuration.dto.js';
import { EncryptionService } from '../../common/services/encryption.service.js';
import { PrismaService } from '../../database/prisma.service.js';
import { PaginatedResponse, PaginationQueryDto } from '../../common/dtos/pagination.dto.js';
import { paginate, paginateOutput } from '../../common/utils/pagination.utils.js';
import nodemailer, { Transporter } from 'nodemailer';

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

    const transporter = await this.createTransporter(smtpConfiguration.id);
    const isTransporterOk = await this.checkTransporter(transporter);

    if(isTransporterOk.ok === false){
      await this.prisma.smtpConfiguration.delete({ where: { id: smtpConfiguration.id }});
      throw new UnprocessableEntityException(`SMTP Transporter verification failed: '${isTransporterOk.error}'`);
    }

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

  async findOne(id: string, projectId?: string): Promise<SmtpConfigurationListItemDTO> {
    const smtpCOnfiguration = await this.prisma.smtpConfiguration.findUnique({
      where: { id, ...(projectId && { projectId }) }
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

    return this.prisma.smtpConfiguration.update({
      where: { id },
      data: updateData,
      select: this.select,
    });
  }

  async createTransporter(id: string): Promise<Transporter> {
    const smtpConfiguration = await this.prisma.smtpConfiguration.findUnique({ where: { id }});

    if (!smtpConfiguration) {
      throw new NotFoundException();
    }

    if (smtpConfiguration.active !== true) {
      throw new ConflictException("Smtp configuration is inactive for this smtp message!");
    }

    const { host, port, username, encryptedPassword } = smtpConfiguration;

    const password = this.encryptionService.decrypt(encryptedPassword);

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: (Number(port) === 465),
      auth: {
        type: 'login',
        user: username,
        pass: password,
      }
    });

    return transporter;
  }

  async verifyTransporter(id: string) {
    const transporter = await this.createTransporter(id);
    const isTransporterOk = await this.checkTransporter(transporter);

    if(isTransporterOk.ok === false) {
      throw new UnprocessableEntityException(`SMTP Configuration error: ${isTransporterOk.error}`);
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
