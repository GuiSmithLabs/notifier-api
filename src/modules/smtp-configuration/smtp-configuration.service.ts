import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateSmtpConfigurationDTO, SmtpConfigurationListItemDTO, UpdateSmtpConfigurationDto } from './smtp-configuration.dto.js';
import { EncryptionService } from '../../common/services/encryption.service.js';
import { PrismaService } from '../../database/prisma.service.js';
import { PaginatedResponse, PaginationQueryDto } from '../../common/dtos/pagination.dto.js';
import { paginate, paginateOutput } from '../../common/utils/pagination.utils.js';

@Injectable()
export class SmtpConfigurationService {

  constructor(
    private readonly encryptionService: EncryptionService,
    private readonly prisma: PrismaService,
  ) { }

  private readonly select = {
    id: true,
    name: true,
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
    
    return this.prisma.smtpConfiguration.create({
      data: { ...smtpData, encryptedPassword },
      select: this.select
    });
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

  async findOne(id: string): Promise<SmtpConfigurationListItemDTO> {
    const smtpCOnfiguration = await this.prisma.smtpConfiguration.findUnique({
      where: { id }
    });

    if(!smtpCOnfiguration){
      throw new NotFoundException();
    }

    return smtpCOnfiguration;
  }

  async update(id: string, data: UpdateSmtpConfigurationDto) {
    await this.findOne(id);
    const { password, ...smtpData } = data;

    const updateData: UpdateSmtpConfigurationDto & { encryptedPassword?: string } = { ...smtpData };

    if(password) {
      updateData.encryptedPassword = this.encryptionService.encrypt(password);
    }

    return this.prisma.smtpConfiguration.update({
      where: { id },
      data: updateData,
      select: this.select,
    });
  }
}
