import "server-only";
import { requireAuthenticatedUser } from "@/lib/auth-session";
import { getDatabase } from "./client";
import { ownerRepository } from "./repository";

export async function getMyRepository() {
  const user = await requireAuthenticatedUser();
  const repository = ownerRepository(getDatabase(), user);
  await repository.ensureAccount();
  return repository;
}
