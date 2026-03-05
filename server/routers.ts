import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import { TRPCError } from "@trpc/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getSessionCookieOptions } from "./_core/cookies";
import { sdk } from "./_core/sdk";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { getUserByLocalLogin } from "./db";
import { streamsRouter } from "./routers/streams";
import { usersRouter } from "./routers/users";
import { webhookRouter } from "./routers/webhook";

export const appRouter = router({
  system: systemRouter,
  webhook: webhookRouter,

  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),

    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),

    /**
     * Local authentication with login + password (bcrypt).
     * Used for the seeded admin account and any local user.
     * Login accepts the short username (e.g. "admin") or an email address.
     */
    loginLocal: publicProcedure
      .input(
        z.object({
          login: z.string().min(1, "Login requis"),
          password: z.string().min(1, "Mot de passe requis"),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const user = await getUserByLocalLogin(input.login);

        if (!user) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Identifiants incorrects",
          });
        }

        if (!user.password) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Ce compte n'a pas de mot de passe local. Utilisez OAuth.",
          });
        }

        const valid = await bcrypt.compare(input.password, user.password);
        if (!valid) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Identifiants incorrects",
          });
        }

        // Create a session JWT identical to the OAuth flow
        const sessionToken = await sdk.createSessionToken(user.openId, {
          name: user.name ?? input.login,
          expiresInMs: ONE_YEAR_MS,
        });

        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.cookie(COOKIE_NAME, sessionToken, {
          ...cookieOptions,
          maxAge: ONE_YEAR_MS,
        });

        return {
          success: true,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
          },
        } as const;
      }),
  }),

  streams: streamsRouter,
  users: usersRouter,
});

export type AppRouter = typeof appRouter;
