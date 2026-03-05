import { publicProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { streams, streamStats } from "../../drizzle/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { TRPCError } from "@trpc/server";

/**
 * Webhook router for RTMP server events
 * Called by Nginx RTMP module when streams start/stop/update
 */
export const webhookRouter = router({
  /**
   * Called by Nginx RTMP when a stream publishes
   * POST /api/trpc/webhook.onPublish
   * Body: { streamKey, viewers?, bitrate?, resolution?, frameRate? }
   */
  onPublish: publicProcedure
    .input(
      z.object({
        streamKey: z.string().min(1),
        viewers: z.number().int().nonnegative().optional().default(0),
        bitrate: z.number().int().nonnegative().optional().default(0),
        resolution: z.string().optional(),
        frameRate: z.number().int().optional(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const db = await getDb();
        if (!db) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Database connection failed",
          });
        }

        // Find stream by streamKey
        const streamRecords = await db
          .select()
          .from(streams)
          .where(eq(streams.streamKey, input.streamKey))
          .limit(1);
        const stream = streamRecords[0];

        if (!stream) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: `Stream with key ${input.streamKey} not found`,
          });
        }

        // Update stream with live status and current stats
        await db
          .update(streams)
          .set({
            isLive: 1,
            currentViewers: input.viewers,
            bitrate: input.bitrate,
            resolution: input.resolution,
            frameRate: input.frameRate,
            lastPublishAt: new Date(),
          })
          .where(eq(streams.id, stream.id));

        // Record stats snapshot
        await db.insert(streamStats).values({
          streamId: stream.id,
          viewers: input.viewers,
          bitrate: input.bitrate,
          resolution: input.resolution,
          frameRate: input.frameRate,
        });

        console.log(`[Webhook] Stream ${stream.name} is now LIVE`);
        return { success: true, streamId: stream.id };
      } catch (error) {
        console.error("[Webhook] onPublish error:", error);
        throw error;
      }
    }),

  /**
   * Called by Nginx RTMP when a stream stops publishing
   * POST /api/trpc/webhook.onPublishDone
   * Body: { streamKey }
   */
  onPublishDone: publicProcedure
    .input(
      z.object({
        streamKey: z.string().min(1),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const db = await getDb();
        if (!db) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Database connection failed",
          });
        }

        const streamRecords = await db
          .select()
          .from(streams)
          .where(eq(streams.streamKey, input.streamKey))
          .limit(1);
        const stream = streamRecords[0];

        if (!stream) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: `Stream with key ${input.streamKey} not found`,
          });
        }

        // Mark stream as offline
        await db
          .update(streams)
          .set({
            isLive: 0,
            currentViewers: 0,
            bitrate: 0,
          })
          .where(eq(streams.id, stream.id));

        console.log(`[Webhook] Stream ${stream.name} is now OFFLINE`);
        return { success: true, streamId: stream.id };
      } catch (error) {
        console.error("[Webhook] onPublishDone error:", error);
        throw error;
      }
    }),

  /**
   * Update live stream stats (called periodically by Nginx)
   * POST /api/trpc/webhook.updateStats
   * Body: { streamKey, viewers, bitrate, resolution, frameRate }
   */
  updateStats: publicProcedure
    .input(
      z.object({
        streamKey: z.string().min(1),
        viewers: z.number().int().nonnegative(),
        bitrate: z.number().int().nonnegative(),
        resolution: z.string().optional(),
        frameRate: z.number().int().optional(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const db = await getDb();
        if (!db) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Database connection failed",
          });
        }

        const streamRecords = await db
          .select()
          .from(streams)
          .where(eq(streams.streamKey, input.streamKey))
          .limit(1);
        const stream = streamRecords[0];

        if (!stream) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: `Stream with key ${input.streamKey} not found`,
          });
        }

        // Update current stats
        await db
          .update(streams)
          .set({
            currentViewers: input.viewers,
            bitrate: input.bitrate,
            resolution: input.resolution,
            frameRate: input.frameRate,
          })
          .where(eq(streams.id, stream.id));

        // Record stats snapshot every 5 seconds or so
        await db.insert(streamStats).values({
          streamId: stream.id,
          viewers: input.viewers,
          bitrate: input.bitrate,
          resolution: input.resolution,
          frameRate: input.frameRate,
        });

        return { success: true, streamId: stream.id };
      } catch (error) {
        console.error("[Webhook] updateStats error:", error);
        throw error;
      }
    }),
});
