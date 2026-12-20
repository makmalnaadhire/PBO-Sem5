import { NextResponse, type NextRequest } from "next/server";

// Hanya redirect cepat untuk pengunjung tanpa cookie sesi. Ini BUKAN
// pengaman: halaman /audit/[id] dan setiap server action memeriksa sesi
// dan peran sendiri di server. Permintaan POST (server action) diteruskan
// supaya action menolak sendiri dengan pesannya.
export function proxy(request: NextRequest) {
  if (request.method !== "GET" || request.cookies.has("sesi")) {
    return NextResponse.next();
  }
  const url = request.nextUrl.clone();
  url.pathname = "/masuk";
  url.search = `?ke=${encodeURIComponent(request.nextUrl.pathname).replaceAll("%2F", "/")}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: "/audit/:path*",
};
