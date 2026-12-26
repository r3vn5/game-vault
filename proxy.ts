import { NextFetchEvent, NextRequest } from "next/server";
import { getAuth } from "@/lib/auth/server";

export default function proxy(request: NextRequest, event: NextFetchEvent) {
  return getAuth().middleware({
    loginUrl: "/auth",
    publicRoutes: ["/", "/auth"],
  })(request, event);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
