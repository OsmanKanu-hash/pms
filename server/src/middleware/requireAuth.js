// Finds the signed-in user from the session cookie and sets ctx.user.
import { parseCookies } from "../core/http.js";
import { findSessionUser } from "../modules/auth/auth.repository.js";
import { SESSION_COOKIE, hashToken } from "../modules/auth/auth.service.js";
import { AppError } from "../utils/AppError.js";

export async function requireAuth(ctx) {
  const token = parseCookies(ctx.req)[SESSION_COOKIE];
  if (!token) throw AppError.unauthorized();
  const user = await findSessionUser(hashToken(token));
  if (!user) throw AppError.unauthorized("Your session has ended. Please sign in again.");
  ctx.user = user;
  ctx.sessionToken = token;
}
