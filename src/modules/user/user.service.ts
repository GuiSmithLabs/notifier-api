import { ConflictException, Injectable, NotFoundException, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { CreateUserDTO, UpdateUserDTO, UserListItemDTO } from './user.dto.js';
import { PaginatedResponse, PaginationQueryDto } from '../../common/dtos/pagination.dto.js';
import { User } from '../../generated/prisma/client.js';
import { paginate, paginateOutput } from '../../common/utils/pagination.utils.js';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UserService {

  constructor(
    private readonly prisma: PrismaService,
  ) { }

  async getHashedPassword(password: string): Promise<string> {
    return await bcrypt.hash(password, 12);
  }

  private select = {
    id: true,
    active: true,
    name: true,
    email: true,
    createdAt: true,
    updatedAt: true,
    lastLoggedAt: true,
    language: true,
  };

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: {
        email
      }
    });
  }

  // Registra o último acesso sem alterar updatedAt (login não é edição do cadastro)
  async registerLogin(user: User): Promise<void> {
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoggedAt: new Date(), updatedAt: user.updatedAt },
    });
  }

  async create(userData: CreateUserDTO): Promise<UserListItemDTO> {
    const user = await this.prisma.$transaction(async tx => {
      const existingEmail = await tx.user.findUnique({ where: { email: userData.email } });

      if (existingEmail) {
        throw new ConflictException('This e-mail is already being used by another user');
      }

      const hashedPassword = await this.getHashedPassword(userData.password);

      const newUser = await tx.user.create({
        data: { ...userData, password: hashedPassword },
        select: this.select,
      });

      return newUser;
    })

    return user;
  }

  async findAll(query: PaginationQueryDto): Promise<PaginatedResponse<UserListItemDTO>> {
    const [users, total] = await Promise.all([
      this.prisma.user.findMany({ ...paginate(query), select: this.select }),
      this.prisma.user.count()
    ]);

    return paginateOutput<UserListItemDTO>(users, total, query);
  }

  async findOne(id: string): Promise<UserListItemDTO> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: this.select,
    });

    if (!user) {
      throw new NotFoundException();
    }

    return user;
  }

  async update(id: string, userData: UpdateUserDTO): Promise<UserListItemDTO> {
    const user = await this.prisma.$transaction(async tx => {
      const existingUser = await tx.user.findUnique({ where: { id } });

      if (!existingUser) {
        throw new NotFoundException();
      }

      if (userData.email && existingUser.email !== userData.email) {
        const existingEmail = await tx.user.findUnique({
          where: {
            email: userData.email,
            NOT: { id }
          }
        });

        if (existingEmail) {
          throw new ConflictException('This email is already being used by another user');
        }
      }

      if (userData.password) {
        userData.password = await this.getHashedPassword(userData.password);
      }

      const updatedUser = await tx.user.update({
        where: { id },
        data: userData,
        select: this.select,
      });

      return updatedUser;
    });

    return user;
  }

}
