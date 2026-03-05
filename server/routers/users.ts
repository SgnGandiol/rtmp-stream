import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { deleteUser, getAllUsers, updateUserRole } from "../db";
import { protectedProcedure, router } from "../_core/trpc";

export const usersRouter = router({
  /**
   * List all users — admin only
   */
  list: protectedProcedure.query(async ({ ctx }) => {
    if (ctx.user.role !== "admin") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Seul un administrateur peut consulter la liste des utilisateurs",
      });
    }
    return getAllUsers();
  }),

  /**
   * Update a user's role — admin only, cannot self-modify
   */
  updateRole: protectedProcedure
    .input(
      z.object({
        id: z.number().int().positive(),
        role: z.enum(["user", "moderator", "admin"]),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (ctx.user.role !== "admin") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Seul un administrateur peut modifier les rôles",
        });
      }
      if (input.id === ctx.user.id) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Vous ne pouvez pas modifier votre propre rôle",
        });
      }
      const updated = await updateUserRole(input.id, input.role);
      if (!updated) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Utilisateur introuvable" });
      }
      return updated;
    }),

  /**
   * Delete a user — admin only, cannot self-delete
   */
  delete: protectedProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ input, ctx }) => {
      if (ctx.user.role !== "admin") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Seul un administrateur peut supprimer des utilisateurs",
        });
      }
      if (input.id === ctx.user.id) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Vous ne pouvez pas supprimer votre propre compte",
        });
      }
      await deleteUser(input.id);
      return { success: true };
    }),
});
