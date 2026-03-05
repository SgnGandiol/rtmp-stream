import { and, desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { createPool } from "mysql2/promise";
import {
  InsertStream,
  InsertStreamHistory,
  InsertUser,
  streamHistory,
  streams,
  users,
} from "../drizzle/schema";
import * as schema from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle<typeof schema>> | null = null;
let _pool: ReturnType<typeof createPool> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      if (!_pool) {
        _pool = await createPool(process.env.DATABASE_URL);
      }
      _db = drizzle(_pool, { schema, mode: "default" }) as unknown as ReturnType<typeof drizzle<typeof schema>>;
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
      _pool = null;
    }
  }
  return _db;
}

// ─── Users ────────────────────────────────────────────────────────────────────

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};

  const textFields = ["name", "email", "loginMethod"] as const;
  type TextField = (typeof textFields)[number];

  const assignNullable = (field: TextField) => {
    const value = user[field];
    if (value === undefined) return;
    const normalized = value ?? null;
    values[field] = normalized;
    updateSet[field] = normalized;
  };

  textFields.forEach(assignNullable);

  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }

  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();

  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(users)
    .where(eq(users.openId, openId))
    .limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ─── Streams ──────────────────────────────────────────────────────────────────

export const RTMP_BASE = "rtmp://172.25.57.135/live";

export function getRtmpUrl(streamKey: string): string {
  return `${RTMP_BASE}/${streamKey}`;
}

export async function getAllStreams(filter?: "active" | "inactive" | "all") {
  const db = await getDb();
  if (!db) return [];

  const rows =
    filter && filter !== "all"
      ? await db
          .select()
          .from(streams)
          .where(eq(streams.status, filter))
          .orderBy(desc(streams.createdAt))
      : await db.select().from(streams).orderBy(desc(streams.createdAt));

  return rows.map((s) => ({ ...s, rtmpUrl: getRtmpUrl(s.streamKey) }));
}

export async function getStreamById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db
    .select()
    .from(streams)
    .where(eq(streams.id, id))
    .limit(1);
  if (result.length === 0) return null;
  const s = result[0];
  return { ...s, rtmpUrl: getRtmpUrl(s.streamKey) };
}

export async function createStream(data: InsertStream) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(streams).values(data);
  const created = await db
    .select()
    .from(streams)
    .where(eq(streams.streamKey, data.streamKey))
    .limit(1);
  if (created.length === 0) throw new Error("Failed to create stream");
  const s = created[0];
  return { ...s, rtmpUrl: getRtmpUrl(s.streamKey) };
}

export async function updateStream(
  id: number,
  data: Partial<Pick<InsertStream, "name" | "description" | "status">>
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(streams).set(data).where(eq(streams.id, id));
  return getStreamById(id);
}

export async function deleteStream(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(streams).where(eq(streams.id, id));
}

export async function streamKeyExists(key: string): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;
  const result = await db
    .select()
    .from(streams)
    .where(eq(streams.streamKey, key))
    .limit(1);
  return result.length > 0;
}

// ─── Local Auth ──────────────────────────────────────────────────────────────────

/**
 * Retrieve a user by their local login identifier.
 * Accepts either the openId "local-admin" pattern or an email.
 */
export async function getUserByLocalLogin(login: string) {
  const db = await getDb();
  if (!db) return undefined;
  // Try openId match first (e.g. "local-admin"), then email
  const byOpenId = await db
    .select()
    .from(users)
    .where(eq(users.openId, `local-${login}`))
    .limit(1);
  if (byOpenId.length > 0) return byOpenId[0];
  const byEmail = await db
    .select()
    .from(users)
    .where(eq(users.email, login))
    .limit(1);
  return byEmail.length > 0 ? byEmail[0] : undefined;
}

// ─── Users Admin ────────────────────────────────────────────────────────────────

export async function getAllUsers() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(users).orderBy(users.createdAt);
}

export async function updateUserRole(
  id: number,
  role: "user" | "moderator" | "admin"
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ role }).where(eq(users.id, id));
  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result[0] ?? null;
}

export async function deleteUser(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(users).where(eq(users.id, id));
}

// ─── Stream History ───────────────────────────────────────────────────────────

export async function addStreamHistory(data: InsertStreamHistory) {
  const db = await getDb();
  if (!db) return;
  await db.insert(streamHistory).values(data);
}

export async function getStreamHistory(streamId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(streamHistory)
    .where(eq(streamHistory.streamId, streamId))
    .orderBy(desc(streamHistory.createdAt));
}

export async function getAllHistory() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(streamHistory).orderBy(desc(streamHistory.createdAt));
}
