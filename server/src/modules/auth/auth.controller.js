import { env } from "../../config/env.js";
import { serializeCookie } from "../../core/http.js";
import * as service from "./auth.service.js";

export async function login(ctx) {
  const { token, maxAgeSeconds, user } = await service.login(ctx.body.email, ctx.body.password);
  ctx.res.setHeader(
    "Set-Cookie",
    serializeCookie(service.SESSION_COOKIE, token, { maxAgeSeconds, secure: env.isProduction }),
  );
  return { user };
}

export async function logout(ctx) {
  await service.logout(ctx.sessionToken, ctx.user);
  ctx.res.setHeader("Set-Cookie", serializeCookie(service.SESSION_COOKIE, "", { maxAgeSeconds: 0, secure: env.isProduction }));
  return { ok: true };
}

export async function me(ctx) {
  return { user: ctx.user };
}
