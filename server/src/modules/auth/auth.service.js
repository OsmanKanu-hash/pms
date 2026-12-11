// Sign-in rules. The browser holds a random token in an httpOnly cookie; the
// database stores only its SHA-256 hash, so a leaked table cannot be replayed.
import { createHash, randomBytes } from "node:crypto";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/AppError.js";
import { verifyPassword } from "../../utils/password.js";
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
    throw AppError.unauthorized("Incorrect email or password.");
  }

  const token = randomBytes(32).toString("hex");
  const maxAgeSeconds = env.sessionDays * 24 * 60 * 60;
  await repository.createSession(hashToken(token), user.id, new Date(Date.now() + maxAgeSeconds * 1000));
  await repository.deleteExpiredSessions();

  return {
    token,
    maxAgeSeconds,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
}

export async function logout(token) {
  await repository.deleteSession(hashToken(token));
}
