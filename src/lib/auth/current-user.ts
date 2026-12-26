import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";

export async function getCurrentUser() {
  const { data: session } = await auth.getSession();
  const identity = session?.user;
  if (!identity?.email) return null;

  return db.user.upsert({
    where: { email: identity.email },
    update: { name: identity.name ?? undefined, image: identity.image ?? undefined },
    create: {
      email: identity.email,
      name: identity.name ?? null,
      image: identity.image ?? null,
    },
  });
}