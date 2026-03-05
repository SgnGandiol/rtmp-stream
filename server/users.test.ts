import { describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import type { User } from "../drizzle/schema";

// ─── Mock database helpers ────────────────────────────────────────────────────

vi.mock("./db", async (importOriginal) => {
  const original = await importOriginal<typeof import("./db")>();
  return {
    ...original,
    getAllUsers: vi.fn().mockResolvedValue([
      {
        id: 1,
        openId: "admin-open-id",
        name: "Admin User",
        email: "admin@example.com",
        loginMethod: "manus",
        role: "admin",
        createdAt: new Date("2024-01-01"),
        updatedAt: new Date("2024-01-01"),
        lastSignedIn: new Date("2024-06-01"),
      },
      {
        id: 2,
        openId: "mod-open-id",
        name: "Mod User",
        email: "mod@example.com",
        loginMethod: "manus",
        role: "moderator",
        createdAt: new Date("2024-02-01"),
        updatedAt: new Date("2024-02-01"),
        lastSignedIn: new Date("2024-06-01"),
      },
      {
        id: 3,
        openId: "user-open-id",
        name: "Regular User",
        email: "user@example.com",
        loginMethod: "manus",
        role: "user",
        createdAt: new Date("2024-03-01"),
        updatedAt: new Date("2024-03-01"),
        lastSignedIn: new Date("2024-06-01"),
      },
    ]),
    updateUserRole: vi.fn().mockImplementation(async (id: number, role: string) => ({
      id,
      openId: "some-open-id",
      name: "Updated User",
      email: "updated@example.com",
      loginMethod: "manus",
      role,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    })),
    deleteUser: vi.fn().mockResolvedValue(undefined),
    // Keep stream mocks working
    getAllStreams: vi.fn().mockResolvedValue([]),
    getStreamById: vi.fn().mockResolvedValue(null),
    createStream: vi.fn().mockResolvedValue(null),
    updateStream: vi.fn().mockResolvedValue(null),
    deleteStream: vi.fn().mockResolvedValue(undefined),
    streamKeyExists: vi.fn().mockResolvedValue(false),
    addStreamHistory: vi.fn().mockResolvedValue(undefined),
    getStreamHistory: vi.fn().mockResolvedValue([]),
    getAllHistory: vi.fn().mockResolvedValue([]),
    getRtmpUrl: vi.fn().mockImplementation((key: string) => `rtmp://172.25.57.135/live/${key}`),
  };
});

// ─── Context helpers ──────────────────────────────────────────────────────────

function makeCtx(role: "admin" | "moderator" | "user", id = 1): TrpcContext {
  const user: User = {
    id,
    openId: `${role}-open-id`,
    name: `${role} User`,
    email: `${role}@example.com`,
    loginMethod: "manus",
    role,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("users.list", () => {
  it("allows admin to list all users", async () => {
    const caller = appRouter.createCaller(makeCtx("admin"));
    const result = await caller.users.list();
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBe(3);
  });

  it("denies moderator from listing users", async () => {
    const caller = appRouter.createCaller(makeCtx("moderator"));
    await expect(caller.users.list()).rejects.toThrow(
      "Seul un administrateur peut consulter la liste des utilisateurs"
    );
  });

  it("denies regular user from listing users", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    await expect(caller.users.list()).rejects.toThrow(
      "Seul un administrateur peut consulter la liste des utilisateurs"
    );
  });
});

describe("users.updateRole", () => {
  it("allows admin to promote a user to moderator", async () => {
    const caller = appRouter.createCaller(makeCtx("admin", 1));
    const result = await caller.users.updateRole({ id: 3, role: "moderator" });
    expect(result?.role).toBe("moderator");
  });

  it("allows admin to promote a user to admin", async () => {
    const caller = appRouter.createCaller(makeCtx("admin", 1));
    const result = await caller.users.updateRole({ id: 3, role: "admin" });
    expect(result?.role).toBe("admin");
  });

  it("prevents admin from modifying their own role", async () => {
    const caller = appRouter.createCaller(makeCtx("admin", 1));
    await expect(caller.users.updateRole({ id: 1, role: "user" })).rejects.toThrow(
      "Vous ne pouvez pas modifier votre propre rôle"
    );
  });

  it("denies moderator from updating roles", async () => {
    const caller = appRouter.createCaller(makeCtx("moderator", 2));
    await expect(caller.users.updateRole({ id: 3, role: "admin" })).rejects.toThrow(
      "Seul un administrateur peut modifier les rôles"
    );
  });

  it("denies regular user from updating roles", async () => {
    const caller = appRouter.createCaller(makeCtx("user", 3));
    await expect(caller.users.updateRole({ id: 2, role: "admin" })).rejects.toThrow(
      "Seul un administrateur peut modifier les rôles"
    );
  });
});

describe("users.delete", () => {
  it("allows admin to delete another user", async () => {
    const caller = appRouter.createCaller(makeCtx("admin", 1));
    const result = await caller.users.delete({ id: 3 });
    expect(result.success).toBe(true);
  });

  it("prevents admin from deleting their own account", async () => {
    const caller = appRouter.createCaller(makeCtx("admin", 1));
    await expect(caller.users.delete({ id: 1 })).rejects.toThrow(
      "Vous ne pouvez pas supprimer votre propre compte"
    );
  });

  it("denies moderator from deleting users", async () => {
    const caller = appRouter.createCaller(makeCtx("moderator", 2));
    await expect(caller.users.delete({ id: 3 })).rejects.toThrow(
      "Seul un administrateur peut supprimer des utilisateurs"
    );
  });

  it("denies regular user from deleting users", async () => {
    const caller = appRouter.createCaller(makeCtx("user", 3));
    await expect(caller.users.delete({ id: 2 })).rejects.toThrow(
      "Seul un administrateur peut supprimer des utilisateurs"
    );
  });
});
