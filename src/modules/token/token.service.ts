import { createHash, randomBytes } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { PaginatedResponse, PaginationQueryDto } from '../../common/dtos/pagination.dto.js';
import { CreatedTokenResponseDto, TokenResponseDto, TokenUpdateDto } from './token.dto.js';
import { PrismaService } from '../../database/prisma.service.js';
import { paginate, paginateOutput } from '../../common/utils/pagination.utils.js';

@Injectable()
export class TokenService {

  constructor(private readonly prisma: PrismaService) {}

  private select = {
    id: true,
    active: true,
    projectId: true,
    createdAt: true,
    lastUsedAt: true
  };

  generateNewToken(): string {
    return randomBytes(32).toString('base64url');
  }

  hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  async create(projectId: string): Promise<CreatedTokenResponseDto> {

    const rawToken = this.generateNewToken();
    const tokenHash = this.hashToken(rawToken);
    const tokenRegister = await this.prisma.token.create({
      data: {
        projectId,
        tokenHash
      },
      select: this.select
    });

    return {
      ...tokenRegister,
      token: rawToken
    }
  }

  async findAll(projectId: string, query: PaginationQueryDto): Promise<PaginatedResponse<TokenResponseDto>> {
    const [tokens, total] = await Promise.all([
      this.prisma.token.findMany({
        where: { projectId },
        ...paginate(query),
        orderBy: { createdAt: 'desc' },
        select: this.select,
      }),
      this.prisma.token.count({
        where: { projectId }
      }),
    ]);

    return paginateOutput(tokens, total, query);
  }

  async findOne(projectId: string, id: string): Promise<TokenResponseDto> {
    const token = await this.prisma.token.findFirst({
      where: {
        projectId,
        id
      },
      select: this.select,
    });

    if(!token){
      throw new NotFoundException();
    }

    return token;
  }

  async update(projectId: string, id: string, data: TokenUpdateDto): Promise<TokenResponseDto> {
    await this.findOne(projectId, id);

    const updatedToken = await this.prisma.token.update({
      where: {
        projectId,
        id
      },
      data,
      select: this.select,
    });

    return updatedToken;
  }

  async remove(projectId: string, id: string): Promise<void> {
    await this.findOne(projectId, id);
    await this.prisma.token.delete({
      where: {
        projectId,
        id
      }
    });
  }
}
