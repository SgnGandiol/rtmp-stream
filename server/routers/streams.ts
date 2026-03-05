import { TRPCError } from "@trpc/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import {
  addStreamHistory,
  createStream,
  deleteStream,
  getAllHistory,
  getAllStreams,
  getRtmpUrl,
  getStreamById,
  getStreamHistory,
  streamKeyExists,
  updateStream,
} from "../db";
import { protectedProcedure, router } from "../_core/trpc";

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function generateUniqueStreamKey(): Promise<string> {
  let key: string;
  let attempts = 0;
  do {
    key = nanoid(16);
    attempts++;
    if (attempts > 10) throw new Error("Failed to generate unique stream key");
  } while (await streamKeyExists(key));
  return key;
}

function canManageStream(role: string): boolean {
  return role === "admin" || role === "moderator";
}

// ─── Router ───────────────────────────────────────────────────────────────────

export const streamsRouter = router({
  /**
   * GET /api/streams — list all streams with optional status filter
   */
  list: protectedProcedure
    .input(
      z
        .object({
          filter: z.enum(["all", "active", "inactive"]).optional().default("all"),
        })
        .optional()
    )
    .query(async ({ input }) => {
      const filter = input?.filter ?? "all";
      return getAllStreams(filter);
    }),

  /**
   * GET /api/streams/:id — get stream details
   */
  getById: protectedProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .query(async ({ input }) => {
      const stream = await getStreamById(input.id);
      if (!stream) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Flux introuvable" });
      }
      return stream;
    }),

  /**
   * POST /api/streams — create a new stream
   * Auto-generates a unique stream_key, default status=active
   */
  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1, "Le nom est requis").max(255),
        description: z.string().max(2000).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!canManageStream(ctx.user.role)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Accès refusé : rôle insuffisant",
        });
      }

      const streamKey = await generateUniqueStreamKey();

      const stream = await createStream({
        name: input.name,
        description: input.description ?? null,
        streamKey,
        status: "active",
        userId: ctx.user.id,
      });

      await addStreamHistory({
        streamId: stream.id,
        streamName: stream.name,
        eventType: "created",
        metadata: JSON.stringify({ rtmpUrl: getRtmpUrl(streamKey) }),
        userId: ctx.user.id,
      });

      return stream;
    }),

  /**
   * PUT /api/streams/:id — update stream name, description or status
   */
  update: protectedProcedure
    .input(
      z.object({
        id: z.number().int().positive(),
        name: z.string().min(1).max(255).optional(),
        description: z.string().max(2000).nullable().optional(),
        status: z.enum(["active", "inactive"]).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!canManageStream(ctx.user.role)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Accès refusé : rôle insuffisant",
        });
      }

      const existing = await getStreamById(input.id);
      if (!existing) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Flux introuvable" });
      }

      const { id, ...updateData } = input;
      const updated = await updateStream(id, updateData);

      // Record history event
      if (input.status && input.status !== existing.status) {
        await addStreamHistory({
          streamId: id,
          streamName: existing.name,
          eventType: input.status === "active" ? "activated" : "deactivated",
          metadata: JSON.stringify({ previousStatus: existing.status }),
          userId: ctx.user.id,
        });
      } else {
        await addStreamHistory({
          streamId: id,
          streamName: existing.name,
          eventType: "updated",
          metadata: JSON.stringify({ changes: updateData }),
          userId: ctx.user.id,
        });
      }

      return updated;
    }),

  /**
   * DELETE /api/streams/:id — delete a stream
   */
  delete: protectedProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ input, ctx }) => {
      if (ctx.user.role !== "admin") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Seul un administrateur peut supprimer un flux",
        });
      }

      const existing = await getStreamById(input.id);
      if (!existing) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Flux introuvable" });
      }

      // Record deletion before deleting
      await addStreamHistory({
        streamId: input.id,
        streamName: existing.name,
        eventType: "deleted",
        metadata: JSON.stringify({ streamKey: existing.streamKey }),
        userId: ctx.user.id,
      });

      await deleteStream(input.id);
      return { success: true };
    }),

  /**
   * Toggle stream status (active ↔ inactive)
   */
  toggleStatus: protectedProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ input, ctx }) => {
      if (!canManageStream(ctx.user.role)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Accès refusé : rôle insuffisant",
        });
      }

      const existing = await getStreamById(input.id);
      if (!existing) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Flux introuvable" });
      }

      const newStatus = existing.status === "active" ? "inactive" : "active";
      const updated = await updateStream(input.id, { status: newStatus });

      await addStreamHistory({
        streamId: input.id,
        streamName: existing.name,
        eventType: newStatus === "active" ? "activated" : "deactivated",
        metadata: JSON.stringify({ previousStatus: existing.status }),
        userId: ctx.user.id,
      });

      return updated;
    }),

  /**
   * Get publication history for a specific stream
   */
  getHistory: protectedProcedure
    .input(z.object({ streamId: z.number().int().positive() }))
    .query(async ({ input }) => {
      return getStreamHistory(input.streamId);
    }),

  /**
   * Get all history events across all streams
   */
  getAllHistory: protectedProcedure.query(async () => {
    return getAllHistory();
  }),

  /**
   * Export streams as CSV data
   */
  exportCsv: protectedProcedure
    .input(
      z
        .object({
          filter: z.enum(["all", "active", "inactive"]).optional().default("all"),
        })
        .optional()
    )
    .query(async ({ input }) => {
      const filter = input?.filter ?? "all";
      const allStreams = await getAllStreams(filter);

      const headers = ["ID", "Nom", "Description", "Stream Key", "Statut", "URL RTMP", "Créé le", "Modifié le"];
      const rows = allStreams.map((s) => [
        s.id.toString(),
        `"${s.name.replace(/"/g, '""')}"`,
        `"${(s.description ?? "").replace(/"/g, '""')}"`,
        s.streamKey,
        s.status,
        s.rtmpUrl,
        new Date(s.createdAt).toISOString(),
        new Date(s.updatedAt).toISOString(),
      ]);

      const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
      return { csv, count: allStreams.length };
    }),
});
