import { Injectable, NotFoundException } from "@nestjs/common";
import type {
  PaginatedResponse,
  PaginationQueryDto,
} from "../../common/dtos/pagination.dto.js";
import {
  paginate,
  paginateOutput,
} from "../../common/utils/pagination.utils.js";
import { PrismaService } from "../../database/prisma.service.js";
import type {
  CreateProjectDto,
  ProjectResponseDto,
  UpdateProjectDto,
} from "./project.dto.js";

@Injectable()
export class ProjectService {
  constructor(private readonly prisma: PrismaService) {}

  create(data: CreateProjectDto): Promise<ProjectResponseDto> {
    return this.prisma.project.create({ data });
  }

  async findAll(
    query: PaginationQueryDto,
  ): Promise<PaginatedResponse<ProjectResponseDto>> {
    const [projects, total] = await Promise.all([
      this.prisma.project.findMany({
        ...paginate(query),
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.project.count(),
    ]);

    return paginateOutput(projects, total, query);
  }

  async findOne(id: string): Promise<ProjectResponseDto> {
    const project = await this.prisma.project.findUnique({ where: { id } });

    if (!project) {
      throw new NotFoundException(`Project ${id} not found`);
    }

    return project;
  }

  async update(
    id: string,
    data: UpdateProjectDto,
  ): Promise<ProjectResponseDto> {
    await this.findOne(id);
    return this.prisma.project.update({ where: { id }, data });
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.prisma.project.delete({ where: { id } });
  }
}
