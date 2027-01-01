import type { AuthUser } from "./types";

export type AccessRule =
  | "user"
  | "admin"
  | "auditor-active"
  | "auditor-any";

export type AccessDecision =
  | { kind: "allow" }
  | { kind: "redirect"; to: string };

export function homeForUser(
  user: Pick<AuthUser, "role" | "status">,
): string {
  if (user.role === "admin") {
    return "/admin";
  }
  if (user.role === "auditor") {
    return user.status === "active" ? "/auditor" : "/auditor/status";
  }
  return "/laporan-saya";
}

export function isAreaPathForUser(
  user: Pick<AuthUser, "role" | "status">,
  pathname: string,
): boolean {
  if (user.role === "admin") {
    return pathname === "/admin" || pathname.startsWith("/admin/");
  }
  if (user.role === "auditor") {
    return pathname === "/auditor" || pathname.startsWith("/auditor/");
  }
  return (
    pathname === "/akun" ||
    pathname === "/lapor" ||
    pathname === "/laporan-saya" ||
    pathname.startsWith("/laporan-saya/") ||
    pathname === "/bookmark"
  );
}

export function areaLabelForUser(
  user: Pick<AuthUser, "role" | "status">,
): string {
  if (user.role === "admin") {
    return "Panel admin";
  }
  if (user.role === "auditor") {
    return user.status === "active" ? "Area auditor" : "Status auditor";
  }
  return "Laporan saya";
}

export function decideAccess(
  user: AuthUser,
  rule: AccessRule,
): AccessDecision {
  if (rule === "user") {
    return user.role === "user"
      ? { kind: "allow" }
      : { kind: "redirect", to: homeForUser(user) };
  }
  if (rule === "admin") {
    return user.role === "admin"
      ? { kind: "allow" }
      : { kind: "redirect", to: homeForUser(user) };
  }
  if (user.role !== "auditor") {
    return { kind: "redirect", to: homeForUser(user) };
  }
  if (rule === "auditor-active" && user.status !== "active") {
    return { kind: "redirect", to: "/auditor/status" };
  }
  return { kind: "allow" };
}
