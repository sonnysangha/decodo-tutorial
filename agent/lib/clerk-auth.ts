import { ForbiddenError, withAuthChallenges, type AuthFn } from "eve/channels/auth";
import { isAllowedUser } from "../../lib/access";

type TokenKind = "session_token" | "oauth_token";

/** Clerk's Frontend API URL, which is also the OAuth issuer, decoded from the publishable key. */
export function clerkIssuer(): string {
  const key = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";
  const encoded = key.split("_")[2] ?? "";
  const host = Buffer.from(encoded, "base64")
    .toString("utf8")
    .replace(/\$$/, "");
  if (!host)
    throw new Error("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY is missing or invalid.");
  return `https://${host}`;
}

/**
 * eve auth function that accepts Clerk credentials:
 * - "session_token": the signed-in browser user (bearer token from useAuth().getToken()).
 * - "oauth_token": an MCP client that went through Clerk's OAuth flow.
 * Returns null when the request carries no valid Clerk token, so the next auth entry can try.
 */
export function clerkAuth(
  accepts: TokenKind | TokenKind[],
  opts: { challenge?: boolean } = {},
): AuthFn<Request> {
  const verify: AuthFn<Request> = async (request) => {
    if (!process.env.CLERK_SECRET_KEY) return null;
    const { createClerkClient } = await import("@clerk/backend");
    const clerk = createClerkClient({
      secretKey: process.env.CLERK_SECRET_KEY,
      publishableKey: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
    });
    const state = await clerk.authenticateRequest(request, {
      acceptsToken: accepts,
    });
    if (!state.isAuthenticated) return null;
    const auth = state.toAuth() as {
      userId?: string | null;
      subject?: string | null;
      tokenType?: string;
    };
    const userId = auth.userId ?? auth.subject;
    if (!userId) return null;
    // Private app: only people on the Clerk allowlist may chat or use MCP.
    if (!(await isAllowedUser(userId))) throw new ForbiddenError();
    return {
      authenticator: "clerk",
      principalId: userId,
      principalType: "user",
      attributes: { tokenType: auth.tokenType ?? "session_token" },
    };
  };
  // The eve channel advertises a plain Bearer challenge; the MCP channel lets oauthResource() add
  // its own challenge with the resource_metadata link instead.
  return opts.challenge === false
    ? verify
    : withAuthChallenges(verify, [{ scheme: "Bearer" }]);
}
