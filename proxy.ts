import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { decrypt, homeForRole, SESSION_COOKIE, type Role } from "./lib/session";

const PROTECTED: { prefix: string; roles: Role[] }[] = [
  { prefix: "/dashboard/admin", roles: ["super_admin"] },
  { prefix: "/dashboard/auditor", roles: ["auditor"] },
  { prefix: "/my-reports", roles: ["public_user"] },
  { prefix: "/saved", roles: ["public_user"] },
];

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const session = await decrypt(request.cookies.get(SESSION_COOKIE)?.value);

  if (pathname === "/dashboard") {
    const target = session ? homeForRole(session.role) : "/login";
    return NextResponse.redirect(new URL(target, request.url));
  }

  if (pathname === "/login" || pathname === "/register") {
    if (session) return NextResponse.redirect(new URL(homeForRole(session.role), request.url));
    return NextResponse.next();
  }

  const rule = PROTECTED.find((r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`));
  if (!rule) return NextResponse.next();

  if (!session) {
    const url = new URL("/login", request.url);
    url.searchParams.set("callbackUrl", pathname + search);
    return NextResponse.redirect(url);
  }

  if (!rule.roles.includes(session.role)) {
    return NextResponse.redirect(new URL(homeForRole(session.role), request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/my-reports/:path*", "/saved/:path*", "/login", "/register"],
};
