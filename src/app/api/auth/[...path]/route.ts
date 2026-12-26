import { getAuth } from "@/lib/auth/server";

type AuthHandlers = ReturnType<ReturnType<typeof getAuth>["handler"]>;

export const GET = (...args: Parameters<AuthHandlers["GET"]>) => getAuth().handler().GET(...args);
export const POST = (...args: Parameters<AuthHandlers["POST"]>) => getAuth().handler().POST(...args);
export const PUT = (...args: Parameters<AuthHandlers["PUT"]>) => getAuth().handler().PUT(...args);
export const DELETE = (...args: Parameters<AuthHandlers["DELETE"]>) => getAuth().handler().DELETE(...args);
export const PATCH = (...args: Parameters<AuthHandlers["PATCH"]>) => getAuth().handler().PATCH(...args);
