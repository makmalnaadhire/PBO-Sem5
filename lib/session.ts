import { jwtVerify, SignJWT } from "jose";

export const SESSION_COOKIE = "edutrax_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

export type Role = "super_admin" | "auditor" | "public_user";

export type SessionPayload = {
  userId: number;
  role: Role;
};

function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET belum diatur");
  return new TextEncoder().encode(secret);
}

export async function encrypt(payload: SessionPayload) {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(key());
}

export async function decrypt(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    if (typeof payload.userId !== "number" || typeof payload.role !== "string") return null;
    return { userId: payload.userId, role: payload.role as Role };
  } catch {
    return null;
  }
}

export function homeForRole(role: Role) {
  if (role === "super_admin") return "/dashboard/admin";
  if (role === "auditor") return "/dashboard/auditor";
  return "/";
}

export function safeCallback(url: string | null | undefined) {
  if (!url || !url.startsWith("/") || url.startsWith("//") || url.startsWith("/\\")) return null;
  return url;
}
