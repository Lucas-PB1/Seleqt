import { getToken } from "next-auth/jwt";
import { type NextRequest, NextResponse } from "next/server";

/**
 * O Auth.js grava o cookie como `__Secure-authjs.session-token` em HTTPS e
 * `authjs.session-token` em HTTP. Atrás de proxy/CDN o protocolo visto aqui
 * pode divergir do usado ao gravar o cookie; se o nome errado for procurado, a
 * sessão parece ausente e `/admin` ↔ `/login` entram em loop. Por isso tenta os
 * dois nomes.
 */
async function hasSession(request: NextRequest) {
  const secret = process.env.AUTH_SECRET;

  for (const secureCookie of [true, false]) {
    const token = await getToken({ req: request, secret, secureCookie });
    if (token) return true;
  }

  return false;
}

export default async function proxy(request: NextRequest) {
  const isLoggedIn = await hasSession(request);
  const isAdminPath = request.nextUrl.pathname.startsWith("/admin");
  const isLoginPath = request.nextUrl.pathname === "/login";

  if (isAdminPath && !isLoggedIn) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isLoginPath && isLoggedIn) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/login"],
};
