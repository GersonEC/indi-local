import { NextResponse, type NextRequest } from "next/server";

function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** /admin asks for ADMIN_PASSWORD, and ADMIN_USER when it is set (otherwise any username). Without a password, only local development gets in. */
export function proxy(request: NextRequest) {
  const password = process.env.ADMIN_PASSWORD;
  const user = process.env.ADMIN_USER;
  if (!password) {
    if (process.env.NODE_ENV === "development") return NextResponse.next();
    return new NextResponse("Not found", { status: 404 });
  }
  const [scheme, encoded] = (request.headers.get("authorization") ?? "").split(" ");
  if (scheme === "Basic" && encoded) {
    let decoded = "";
    try {
      decoded = atob(encoded);
    } catch {}
    const colon = decoded.indexOf(":");
    const userOk = !user || same(decoded.slice(0, colon), user);
    const passwordOk = same(decoded.slice(colon + 1), password);
    if (colon >= 0 && userOk && passwordOk) return NextResponse.next();
  }
  return new NextResponse("Accesso riservato", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="INDI admin", charset="UTF-8"' },
  });
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
