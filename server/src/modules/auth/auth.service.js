// Sign-in rules. The browser holds a random token in an httpOnly cookie; the
// database stores only its SHA-256 hash, so a leaked table cannot be replayed.
import { createHash, randomBytes } from "node:crypto";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/AppError.js";
import { verifyPassword } from "../../utils/password.js";
import * as audit from "../audit/audit.service.js";
import * as repository from "./auth.repository.js";

export const SESSION_COOKIE = "pms_session";

export function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export async function login(email, password) {
  const user = await repository.findUserByEmail(email);
  const passwordMatches = user ? await verifyPassword(password, user.passwordHash) : false;
  // One message for every failure, so the form does not reveal which emails exist.
  if (!user || !user.isActive || !passwordMatches) {
    // The log says why, for the administrator; the person signing in is not told.
    const reason = !user ? "No account has this email" : !user.isActive ? "The account is turned off" : "Wrong password";
    await audit.record(user ?? { id: null, name: email, role: null }, {
      action: "sign_in_failed", area: "auth", recordId: user?.id ?? null,
      summary: user ? `Failed sign-in to ${user.name}'s account` : `Failed sign-in with an unknown email (${email})`,
      changes: [{ field: "Email typed", to: email }, { field: "Reason", to: reason }],
    });
    throw AppError.unauthorized("Incorrect email or password.");
  }

  const token = randomBytes(32).toString("hex");
  const maxAgeSeconds = env.sessionDays * 24 * 60 * 60;
  await repository.createSession(hashToken(token), user.id, new Date(Date.now() + maxAgeSeconds * 1000));
  await repository.deleteExpiredSessions();
  await audit.record(user, { action: "sign_in", area: "auth", recordId: user.id, summary: "Signed in" });

  return {
    token,
    maxAgeSeconds,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
}

export async function logout(token, user) {
  await repository.deleteSession(hashToken(token));
  if (user) await audit.record(user, { action: "sign_out", area: "auth", recordId: user.id, summary: "Signed out" });
}
