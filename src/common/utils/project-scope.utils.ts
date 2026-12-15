import { BadRequestException, ForbiddenException } from "@nestjs/common";

// A project token fixes the project; an admin must name it explicitly
export function resolveProjectId(
  tokenProjectId: string | undefined,
  requestedProjectId: string | undefined,
): string {
  if (tokenProjectId) {
    if (requestedProjectId && requestedProjectId !== tokenProjectId) {
      throw new ForbiddenException("projectId does not match the project token");
    }
    return tokenProjectId;
  }

  if (!requestedProjectId) {
    throw new BadRequestException("projectId is required");
  }

  return requestedProjectId;
}
