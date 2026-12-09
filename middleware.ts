import { NextRequest, NextResponse } from "next/server";

const CANONICAL_HOST = "loja.unrush.com.br";
const REDIRECT_HOSTS = new Set(["unrush.com.br", "www.unrush.com.br"]);

export function middleware(request: NextRequest) {
  const hostname = request.nextUrl.hostname.toLowerCase();

  if (!REDIRECT_HOSTS.has(hostname)) {
    return NextResponse.next();
  }

  const destination = request.nextUrl.clone();
  destination.protocol = "https:";
  destination.hostname = CANONICAL_HOST;
  destination.port = "";

  return NextResponse.redirect(destination, 308);
}

export const config = {
  matcher: ["/:path*"],
};
