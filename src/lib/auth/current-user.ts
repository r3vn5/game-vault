import { getAuth } from "@/lib/auth/server";
import { db } from "@/lib/db";

export async function getCurrentUser() {
  const { data: session } = await getAuth().getSession();
  const identity = session?.user;
  if (!identity?.email) return null;

  return db.user.upsert({
    where: { email: identity.email },
    update: {},
    create: {
      email: identity.email,
      name: identity.name ?? null,
      image: identity.image ?? null,
    },
  });
}