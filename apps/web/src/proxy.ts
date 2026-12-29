import { NextResponse, type NextRequest } from "next/server";

import { PATH_HEADER } from "@/lib/login-path";

export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set(PATH_HEADER, request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/((?!api/|_next/|.*\\.(?:ico|png|jpg|svg|webp|txt|xml|webmanifest|woff2?)$).*)"],
};
