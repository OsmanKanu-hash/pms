// Rules for managing team members.
import { withTransaction } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";
import { messages } from "../../utils/entryMessages.js";
import { hashPassword } from "../../utils/password.js";
import { deleteSessionsForUser } from "../auth/auth.repository.js";
import { changesBetween, fields, roleLabel, summaries } from "../audit/audit.describe.js";
import * as audit from "../audit/audit.service.js";
import * as repository from "./users.repository.js";

export function list() {
  return repository.list();
}

export async function create({ name, email, password, role }, actor) {
  const passwordHash = await hashPassword(password);
  try {
    return await withTransaction(async (client) => {
      const user = await repository.insert({ name, email, role, passwordHash }, client);
      await audit.record(actor, {
        action: "create", area: "access", recordId: user.id,
        summary: summaries.user.create(user), changes: changesBetween(null, fields.user(user)),
      }, client);
      return user;
    });
  } catch (error) {
    if (error.code === "23505") throw AppError.forField("email", messages.emailTaken(), 409);
    throw error;
  }
}

async function assertNotLastAdministrator(user, message, client) {
  if (user.role === "administrator" && (await repository.countActiveAdministrators(client)) <= 1) {
    throw AppError.forField("role", message);
  }
}

export async function update(id, { name, role, password }, actor) {
  const passwordHash = password ? await hashPassword(password) : null;
  return withTransaction(async (client) => {
    const user = await repository.findById(id, client);
    if (!user) throw AppError.notFound("Team member not found.");
    if (role !== user.role) await assertNotLastAdministrator(user, messages.lastAdministratorRole(), client);

    const updated = await repository.update(id, { name, role }, client);
    if (passwordHash) await repository.updatePassword(id, passwordHash, client);
    // A changed role or password signs the person out everywhere.
    if (passwordHash || role !== user.role) await deleteSessionsForUser(id, client);

    // The password itself is never logged, only that it was changed.
    const changes = changesBetween(fields.user(user), fields.user(updated));
    if (passwordHash) changes.push({ field: "Password", to: "Changed" });
    const summary = role !== user.role
      ? `Changed ${updated.name}'s role from ${roleLabel(user.role)} to ${roleLabel(role)}`
      : passwordHash && changes.length === 1 ? `Changed ${updated.name}'s password` : summaries.user.update(updated);
    await audit.record(actor, { action: "update", area: "access", recordId: id, summary, changes }, client);
    return updated;
  });
}

export async function remove(id, currentUser) {
  if (id === currentUser.id) throw AppError.badRequest("You cannot remove your own account.");
  return withTransaction(async (client) => {
    const user = await repository.findById(id, client);
    if (!user) throw AppError.notFound("Team member not found.");
    await assertNotLastAdministrator(user, messages.lastAdministratorRemove(), client);
    await repository.remove(id, client);
    await audit.record(currentUser, {
      action: "delete", area: "access", recordId: id,
      summary: summaries.user.delete(user), changes: changesBetween(fields.user(user), null),
    }, client);
  });
}
