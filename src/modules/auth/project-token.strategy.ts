import { Injectable } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { Strategy } from "passport-strategy";
import { ExtractJwt } from "passport-jwt";
import { PrismaService } from "../../database/prisma.service.js";
import { TokenService } from "../token/token.service.js";
import { PROJECT_TOKEN_AUTH } from "../../common/guards/auth-mode.js";
import type { AuthenticatedRequest } from "../../common/types/authenticated-request.js";

type VerifyCallback = (
  error: Error | null,
  user?: object | false,
  info?: unknown,
) => void;

// Passport has no built-in strategy for opaque bearer tokens, so this one
// extracts the token and delegates validation to the verify callback that
// PassportStrategy injects (our validate method).
class BearerTokenStrategy extends Strategy {
  constructor(
    private readonly verify: (
      req: AuthenticatedRequest,
      token: string,
      done: VerifyCallback,
    ) => void,
  ) {
    super();
  }

  authenticate(req: AuthenticatedRequest) {
    const token = ExtractJwt.fromAuthHeaderAsBearerToken()(req);

    if (!token) {
      return this.fail(401);
    }

    this.verify(req, token, (error, user, info) => {
      if (error) return this.error(error);
      if (!user) return this.fail(info as string, 401);
      this.success(user, info);
    });
  }
}

@Injectable()
export class ProjectTokenStrategy extends PassportStrategy(
  BearerTokenStrategy,
  PROJECT_TOKEN_AUTH,
) {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokenService: TokenService,
  ) {
    super();
  }

  async validate(req: AuthenticatedRequest, rawToken: string) {
    const token = await this.prisma.token.findUnique({
      where: { tokenHash: this.tokenService.hashToken(rawToken) },
      include: { project: { select: { active: true } } },
    });

    if (!token?.active || !token.project.active) {
      return null;
    }

    await this.prisma.token.update({
      where: { id: token.id },
      data: { lastUsedAt: new Date() },
    });

    req.projectId = token.projectId;

    return { projectId: token.projectId, tokenId: token.id };
  }
}
