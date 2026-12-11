// Rules for managing team members.
import { AppError } from "../../utils/AppError.js";
import { hashPassword } from "../../utils/password.js";
import { deleteSessionsForUser } from "../auth/auth.repository.js";
import * as repository from "./users.repository.js";

export function list() {
  return repository.list();
}

export async function create({ name, email, password, role }) {
  try {
    return await repository.insert({ name, email, role, passwordHash: await hashPassword(password) });
  } catch (error) {
    if (error.code === "23505") throw AppError.conflict("A team member with this email already exists.");
    throw error;
  }
}

async function assertNotLastAdministrator(user) {
  if (user.role === "administrator" && (await repository.countActiveAdministrators()) <= 1) {
    throw AppError.badRequest("Keep at least one administrator in the system.");
  }
}

export async function update(id, { name, role, password }) {
  const user = await repository.findById(id);
  if (!user) throw AppError.notFound("Team member not found.");
  if (role !== user.role) await assertNotLastAdministrator(user);

  const updated = await repository.update(id, { name, role });
  if (password) await repository.updatePassword(id, await hashPassword(password));
  // A changed role or password signs the person out everywhere.
  if (password || role !== user.role) await deleteSessionsForUser(id);
  return updated;
}

export async function remove(id, currentUser) {
  if (id === currentUser.id) throw AppError.badRequest("You cannot remove your own account.");
  const user = await repository.findById(id);
  if (!user) throw AppError.notFound("Team member not found.");
  await assertNotLastAdministrator(user);
  await repository.remove(id);
}
