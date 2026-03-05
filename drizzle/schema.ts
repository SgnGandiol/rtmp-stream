import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  tinyint,
  varchar,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Roles: admin, moderator, user
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  /** Hashed password for local auth (bcrypt). Null for OAuth-only users. */
  password: varchar("password", { length: 255 }),
  role: mysqlEnum("role", ["user", "moderator", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * RTMP Streams table
 * Each stream has a unique auto-generated stream_key
 * RTMP URL: rtmp://172.25.57.135/live/{stream_key}
 */
export const streams = mysqlTable("streams", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  streamKey: varchar("streamKey", { length: 64 }).notNull().unique(),
  status: mysqlEnum("status", ["active", "inactive"]).default("active").notNull(),
  userId: int("userId").notNull(),
  // Real-time stats
  isLive: tinyint("isLive").default(0).notNull(),
  currentViewers: int("currentViewers").default(0).notNull(),
  bitrate: int("bitrate").default(0).notNull(),
  resolution: varchar("resolution", { length: 20 }),
  frameRate: int("frameRate"),
  lastPublishAt: timestamp("lastPublishAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Stream = typeof streams.$inferSelect;
export type InsertStream = typeof streams.$inferInsert;

/**
 * Stream publication history
 * Tracks all events (created, activated, deactivated, updated, deleted)
 */
export const streamHistory = mysqlTable("stream_history", {
  id: int("id").autoincrement().primaryKey(),
  streamId: int("streamId").notNull(),
  streamName: varchar("streamName", { length: 255 }).notNull(),
  eventType: mysqlEnum("eventType", [
    "created",
    "activated",
    "deactivated",
    "updated",
    "deleted",
  ]).notNull(),
  metadata: text("metadata"),
  userId: int("userId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type StreamHistory = typeof streamHistory.$inferSelect;
export type InsertStreamHistory = typeof streamHistory.$inferInsert;

/**
 * Stream statistics history
 * Records viewer count, bitrate, and stream health metrics
 */
export const streamStats = mysqlTable("stream_stats", {
  id: int("id").autoincrement().primaryKey(),
  streamId: int("streamId").notNull(),
  viewers: int("viewers").default(0).notNull(),
  bitrate: int("bitrate").default(0).notNull(),
  resolution: varchar("resolution", { length: 20 }),
  frameRate: int("frameRate"),
  recordedAt: timestamp("recordedAt").defaultNow().notNull(),
});

export type StreamStats = typeof streamStats.$inferSelect;
export type InsertStreamStats = typeof streamStats.$inferInsert;

/**
 * Admin-generated invitation links with pre-assigned roles.
 * Tokens expire after 48h. Status: pending -> accepted | revoked | expired.
 */
export const invitations = mysqlTable("invitations", {
  id: int("id").autoincrement().primaryKey(),
  email: varchar("email", { length: 320 }).notNull(),
  role: mysqlEnum("role", ["user", "moderator", "admin"]).default("user").notNull(),
  token: varchar("token", { length: 128 }).notNull().unique(),
  status: mysqlEnum("status", ["pending", "accepted", "revoked", "expired"])
    .default("pending")
    .notNull(),
  invitedBy: int("invitedBy").notNull(),
  inviterName: varchar("inviterName", { length: 255 }),
  expiresAt: timestamp("expiresAt").notNull(),
  acceptedAt: timestamp("acceptedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Invitation = typeof invitations.$inferSelect;
export type InsertInvitation = typeof invitations.$inferInsert;
