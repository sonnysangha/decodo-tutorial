import "server-only";
import { auth } from "@clerk/nextjs/server";
import { isAllowedUser } from "./access";

/** Returns the signed-in, allowlisted user's id, or a 401/403 response for route handlers to return. */
export async function requireUser(): Promise<{ userId: string } | { response: Response }> {
  const { userId } = await auth();
  if (!userId) return { response: Response.json({ error: "Sign in to use the tracker." }, { status: 401 }) };
  if (!(await isAllowedUser(userId))) {
    return { response: Response.json({ error: "This app is private." }, { status: 403 }) };
  }
  return { userId };
}
