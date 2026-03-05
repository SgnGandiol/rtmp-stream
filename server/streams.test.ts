import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import type { User } from "../drizzle/schema";

// ─── Mock database helpers ────────────────────────────────────────────────────

vi.mock("./db", () => ({
  getAllStreams: vi.fn().mockResolvedValue([
    {
      id: 1,
      name: "Test Stream",
      description: "A test stream",
      streamKey: "testkey123",
      status: "active",
      userId: 1,
      rtmpUrl: "rtmp://172.25.57.135/live/testkey123",
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
  ]),
  getStreamById: vi.fn().mockImplementation(async (id: number) => {
    if (id === 1) {
      return {
        id: 1,
        name: "Test Stream",
        description: "A test stream",
        streamKey: "testkey123",
        status: "active",
        userId: 1,
        rtmpUrl: "rtmp://172.25.57.135/live/testkey123",
        createdAt: new Date("2024-01-01"),
        updatedAt: new Date("2024-01-01"),
      };
    }
    return null;
  }),
  createStream: vi.fn().mockResolvedValue({
    id: 2,
    name: "New Stream",
    description: null,
    streamKey: "newkey456",
    status: "active",
    userId: 1,
    rtmpUrl: "rtmp://172.25.57.135/live/newkey456",
    createdAt: new Date(),
    updatedAt: new Date(),
  }),
  updateStream: vi.fn().mockResolvedValue({
    id: 1,
    name: "Updated Stream",
    description: "Updated description",
    streamKey: "testkey123",
    status: "inactive",
    userId: 1,
    rtmpUrl: "rtmp://172.25.57.135/live/testkey123",
    createdAt: new Date("2024-01-01"),
    updatedAt: new Date(),
  }),
  deleteStream: vi.fn().mockResolvedValue(undefined),
  streamKeyExists: vi.fn().mockResolvedValue(false),
  addStreamHistory: vi.fn().mockResolvedValue(undefined),
  getStreamHistory: vi.fn().mockResolvedValue([
    {
      id: 1,
      streamId: 1,
      streamName: "Test Stream",
      eventType: "created",
      metadata: '{"rtmpUrl":"rtmp://172.25.57.135/live/testkey123"}',
      userId: 1,
      createdAt: new Date("2024-01-01"),
    },
  ]),
  getAllHistory: vi.fn().mockResolvedValue([]),
  getRtmpUrl: vi.fn().mockImplementation((key: string) => `rtmp://172.25.57.135/live/${key}`),
}));

// ─── Context helpers ──────────────────────────────────────────────────────────

function makeCtx(role: "admin" | "moderator" | "user"): TrpcContext {
  const user: User = {
    id: 1,
    openId: "test-user",
    name: "Test User",
    email: "test@example.com",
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

describe("streams.list", () => {
  it("returns streams for authenticated user", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    const result = await caller.streams.list({ filter: "all" });
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
  });

  it("includes rtmpUrl in each stream", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    const result = await caller.streams.list({ filter: "all" });
    result.forEach((s) => {
      expect(s.rtmpUrl).toMatch(/^rtmp:\/\/172\.25\.57\.135\/live\/.+/);
    });
  });
});

describe("streams.getById", () => {
  it("returns stream details for valid id", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    const result = await caller.streams.getById({ id: 1 });
    expect(result.id).toBe(1);
    expect(result.name).toBe("Test Stream");
    expect(result.rtmpUrl).toBe("rtmp://172.25.57.135/live/testkey123");
  });

  it("throws NOT_FOUND for invalid id", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    await expect(caller.streams.getById({ id: 9999 })).rejects.toThrow("Flux introuvable");
  });
});

describe("streams.create", () => {
  it("allows admin to create a stream", async () => {
    const caller = appRouter.createCaller(makeCtx("admin"));
    const result = await caller.streams.create({ name: "New Stream" });
    expect(result.name).toBe("New Stream");
    expect(result.status).toBe("active");
    expect(result.rtmpUrl).toMatch(/^rtmp:\/\/172\.25\.57\.135\/live\/.+/);
  });

  it("allows moderator to create a stream", async () => {
    const caller = appRouter.createCaller(makeCtx("moderator"));
    const result = await caller.streams.create({ name: "Mod Stream" });
    expect(result).toBeDefined();
  });

  it("denies regular user from creating a stream", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    await expect(caller.streams.create({ name: "User Stream" })).rejects.toThrow(
      "Accès refusé"
    );
  });

  it("rejects empty stream name", async () => {
    const caller = appRouter.createCaller(makeCtx("admin"));
    await expect(caller.streams.create({ name: "" })).rejects.toThrow();
  });
});

describe("streams.update", () => {
  it("allows admin to update a stream", async () => {
    const caller = appRouter.createCaller(makeCtx("admin"));
    const result = await caller.streams.update({
      id: 1,
      name: "Updated Stream",
      status: "inactive",
    });
    expect(result).toBeDefined();
  });

  it("denies regular user from updating a stream", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    await expect(
      caller.streams.update({ id: 1, name: "Hacked" })
    ).rejects.toThrow("Accès refusé");
  });
});

describe("streams.delete", () => {
  it("allows admin to delete a stream", async () => {
    const caller = appRouter.createCaller(makeCtx("admin"));
    const result = await caller.streams.delete({ id: 1 });
    expect(result.success).toBe(true);
  });

  it("denies moderator from deleting a stream", async () => {
    const caller = appRouter.createCaller(makeCtx("moderator"));
    await expect(caller.streams.delete({ id: 1 })).rejects.toThrow(
      "Seul un administrateur"
    );
  });

  it("denies regular user from deleting a stream", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    await expect(caller.streams.delete({ id: 1 })).rejects.toThrow(
      "Seul un administrateur"
    );
  });
});

describe("streams.toggleStatus", () => {
  it("allows admin to toggle stream status", async () => {
    const caller = appRouter.createCaller(makeCtx("admin"));
    const result = await caller.streams.toggleStatus({ id: 1 });
    expect(result).toBeDefined();
  });

  it("denies regular user from toggling status", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    await expect(caller.streams.toggleStatus({ id: 1 })).rejects.toThrow("Accès refusé");
  });
});

describe("streams.getHistory", () => {
  it("returns history for a stream", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    const result = await caller.streams.getHistory({ streamId: 1 });
    expect(Array.isArray(result)).toBe(true);
    expect(result[0]?.eventType).toBe("created");
  });
});

describe("streams.exportCsv", () => {
  it("returns CSV data with headers", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    const result = await caller.streams.exportCsv({ filter: "all" });
    expect(result.csv).toContain("ID,Nom,Description,Stream Key,Statut,URL RTMP");
    expect(typeof result.count).toBe("number");
  });
});

describe("RTMP URL generation", () => {
  it("generates correct RTMP URL format", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    const streams = await caller.streams.list({ filter: "all" });
    for (const stream of streams) {
      expect(stream.rtmpUrl).toBe(`rtmp://172.25.57.135/live/${stream.streamKey}`);
    }
  });
});
