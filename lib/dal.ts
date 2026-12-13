import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { redirect } from "next/navigation";
import { prisma } from "./db";
import { decrypt, homeForRole, SESSION_COOKIE, type Role } from "./session";

export type CurrentUser = {
  id: number;
  nama: string;
  email: string;
  role: Role;
};

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await decrypt(token);
  if (!session) return null;

  const user = await prisma.user.findUnique({ where: { id_user: session.userId } });
  if (!user || user.status_akun !== "active") return null;

  return { id: user.id_user, nama: user.nama, email: user.email, role: user.role };
});

export async function requireRole(roles: Role[], callbackUrl: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  if (!roles.includes(user.role)) redirect(homeForRole(user.role));
  return user;
}
