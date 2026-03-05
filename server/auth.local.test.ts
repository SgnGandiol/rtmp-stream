import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import { COOKIE_NAME } from "../shared/const";
import type { TrpcContext } from "./_core/context";

// ─── Mock db helpers ──────────────────────────────────────────────────────────
vi.mock("./db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./db")>();
  return {
    ...actual,
    getUserByLocalLogin: vi.fn(),
  };
});

// ─── Mock sdk.createSessionToken ─────────────────────────────────────────────
vi.mock("./_core/sdk", () => ({
  sdk: {
    createSessionToken: vi.fn().mockResolvedValue("mock-session-token"),
  },
}));

import { getUserByLocalLogin } from "./db";

// ─── Helpers ──────────────────────────────────────────────────────────────────

type CookieCall = { name: string; value: string; options: Record<string, unknown> };

function createPublicContext(): { ctx: TrpcContext; setCookies: CookieCall[] } {
  const setCookies: CookieCall[] = [];
  const ctx: TrpcContext = {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      cookie: (name: string, value: string, options: Record<string, unknown>) => {
        setCookies.push({ name, value, options });
      },
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
  return { ctx, setCookies };
}

const mockAdminUser = {
  id: 1,
  openId: "local-admin",
  name: "Administrateur",
  email: "admin@rtmp-manager.local",
  loginMethod: "local",
  // bcrypt hash of "admin" with 10 rounds (generated with bcryptjs.hashSync)
  password: "$2b$10$qZE6/4qooEmT2.l6w8Dhvu/5xOHdJbamOaUOdYeRi.lPUm2MnGMyW",
  role: "admin" as const,
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date(),
};

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("auth.loginLocal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should succeed with correct credentials and set session cookie", async () => {
    vi.mocked(getUserByLocalLogin).mockResolvedValue(mockAdminUser);

    const { ctx, setCookies } = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.auth.loginLocal({
      login: "admin",
      password: "admin",
    });

    expect(result.success).toBe(true);
    expect(result.user.role).toBe("admin");
    expect(result.user.name).toBe("Administrateur");
    expect(setCookies).toHaveLength(1);
    expect(setCookies[0]?.name).toBe(COOKIE_NAME);
    expect(setCookies[0]?.value).toBe("mock-session-token");
  });

  it("should reject with wrong password", async () => {
    vi.mocked(getUserByLocalLogin).mockResolvedValue(mockAdminUser);

    const { ctx } = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.auth.loginLocal({ login: "admin", password: "wrongpassword" })
    ).rejects.toMatchObject({
      message: "Identifiants incorrects",
    });
  });

  it("should reject when user does not exist", async () => {
    vi.mocked(getUserByLocalLogin).mockResolvedValue(undefined);

    const { ctx } = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.auth.loginLocal({ login: "unknown", password: "admin" })
    ).rejects.toMatchObject({
      message: "Identifiants incorrects",
    });
  });

  it("should reject when user has no local password (OAuth-only account)", async () => {
    vi.mocked(getUserByLocalLogin).mockResolvedValue({
      ...mockAdminUser,
      password: null,
    });

    const { ctx } = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.auth.loginLocal({ login: "admin", password: "admin" })
    ).rejects.toMatchObject({
      message: expect.stringContaining("OAuth"),
    });
  });

  it("should reject empty login or password", async () => {
    const { ctx } = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.auth.loginLocal({ login: "", password: "admin" })
    ).rejects.toThrow();

    await expect(
      caller.auth.loginLocal({ login: "admin", password: "" })
    ).rejects.toThrow();
  });
});
