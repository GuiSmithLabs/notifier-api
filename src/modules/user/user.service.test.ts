import { jest } from "@jest/globals";
import { ConflictException, NotFoundException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import * as bcrypt from "bcrypt";
import { PrismaService } from "../../database/prisma.service.js";
import { UserService } from "./user.service.js";

const USER_ID = "8f14e45f-ceea-4e67-a1f2-0c0a9d1f5b11";

const buildTx = () => ({
  user: {
    findUnique: jest.fn<(args: any) => Promise<any>>(),
    create: jest.fn<(args: any) => Promise<any>>(),
    update: jest.fn<(args: any) => Promise<any>>(),
  },
});

describe("UserService", () => {
  let service: UserService;
  let tx: ReturnType<typeof buildTx>;
  let prisma: {
    user: { update: jest.Mock<(args: any) => Promise<any>> };
    $transaction: jest.Mock<(fn: any) => Promise<any>>;
  };

  beforeEach(async () => {
    tx = buildTx();
    prisma = {
      user: { update: jest.fn<(args: any) => Promise<any>>() },
      $transaction: jest.fn(async (fn: (t: typeof tx) => Promise<unknown>) =>
        fn(tx),
      ),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [UserService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = moduleRef.get(UserService);
  });

  describe("registerLogin", () => {
    it("sets lastLoggedAt and keeps updatedAt untouched", async () => {
      const updatedAt = new Date("2026-01-01T10:00:00Z");
      const before = Date.now();

      await service.registerLogin({ id: USER_ID, updatedAt } as any);

      expect(prisma.user.update).toHaveBeenCalledTimes(1);
      const { where, data } = prisma.user.update.mock.calls[0][0];
      expect(where).toEqual({ id: USER_ID });
      expect(data.updatedAt).toBe(updatedAt);
      expect(data.lastLoggedAt).toBeInstanceOf(Date);
      expect(data.lastLoggedAt.getTime()).toBeGreaterThanOrEqual(before);
    });
  });

  describe("update", () => {
    it("passes the payload to prisma at the top level of data", async () => {
      tx.user.findUnique.mockResolvedValueOnce({
        id: USER_ID,
        email: "a@example.test",
      });
      tx.user.update.mockResolvedValueOnce({ id: USER_ID, name: "New name" });

      await service.update(USER_ID, { name: "New name", language: "en-US" });

      const args = tx.user.update.mock.calls[0][0];
      expect(args.where).toEqual({ id: USER_ID });
      expect(args.data).toEqual({ name: "New name", language: "en-US" });
      expect(args.data).not.toHaveProperty("userData");
    });

    it("stores a hashed password, never the plain text", async () => {
      tx.user.findUnique.mockResolvedValueOnce({
        id: USER_ID,
        email: "a@example.test",
      });
      tx.user.update.mockResolvedValueOnce({ id: USER_ID });

      await service.update(USER_ID, { password: "new-password" });

      const stored = tx.user.update.mock.calls[0][0].data.password as string;
      expect(stored).not.toBe("new-password");
      expect(await bcrypt.compare("new-password", stored)).toBe(true);
    });

    it("throws NotFound when the user does not exist", async () => {
      tx.user.findUnique.mockResolvedValueOnce(null);

      await expect(
        service.update(USER_ID, { name: "Anyone" }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(tx.user.update).not.toHaveBeenCalled();
    });

    it("throws Conflict when the new e-mail belongs to another user", async () => {
      tx.user.findUnique
        .mockResolvedValueOnce({ id: USER_ID, email: "a@example.test" })
        .mockResolvedValueOnce({ id: "other", email: "b@example.test" });

      await expect(
        service.update(USER_ID, { email: "b@example.test" }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(tx.user.update).not.toHaveBeenCalled();
    });

    it("does not look for conflicts when the e-mail is unchanged", async () => {
      tx.user.findUnique.mockResolvedValueOnce({
        id: USER_ID,
        email: "a@example.test",
      });
      tx.user.update.mockResolvedValueOnce({ id: USER_ID });

      await service.update(USER_ID, { email: "a@example.test" });

      expect(tx.user.findUnique).toHaveBeenCalledTimes(1);
    });
  });

  describe("create", () => {
    it("throws Conflict when the e-mail is already in use", async () => {
      tx.user.findUnique.mockResolvedValueOnce({ id: "other" });

      await expect(
        service.create({
          name: "Name",
          email: "a@example.test",
          password: "secret1",
        }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(tx.user.create).not.toHaveBeenCalled();
    });

    it("hashes the password and forwards the chosen language", async () => {
      tx.user.findUnique.mockResolvedValueOnce(null);
      tx.user.create.mockResolvedValueOnce({ id: USER_ID });

      await service.create({
        name: "Name",
        email: "a@example.test",
        password: "secret1",
        language: "en-US",
      });

      const { data } = tx.user.create.mock.calls[0][0];
      expect(data.language).toBe("en-US");
      expect(data.password).not.toBe("secret1");
    });
  });
});
