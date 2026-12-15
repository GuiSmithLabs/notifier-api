import type { Request } from "express";

// projectId is only present when the caller authenticated with a project token
export type AuthenticatedRequest = Request & { projectId?: string };
