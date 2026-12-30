import "server-only";
import { redirect } from "next/navigation";
import { auth, isAuthConfigured } from "@/auth";

export async function getAuthenticatedUser() {
  if (!isAuthConfigured()) return null;
  const session = await auth();
  const user = session?.user;
  if (!user?.id || !user.id.startsWith("google:") || user.id.length <= 7) return null;
  return { id: user.id, name: user.name, email: user.email };
}

export async function requireAuthenticatedUser() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/");
  return user;
}
