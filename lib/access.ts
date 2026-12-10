import "server-only";

/**
 * Private-app gate. The Clerk allowlist is the single source of truth: a user may use the app, the
 * agent chat and the MCP server only if one of their verified email addresses is on it.
 * Add or remove people in the Clerk Dashboard (Configure → Restrictions → Allowlist) or with
 * `clerk api /allowlist_identifiers`; no redeploy needed. An empty allowlist lets nobody in.
 */
const ALLOWLIST_TTL_MS = 60_000;
const USER_TTL_MS = 5 * 60_000;

let allowlist: { at: number; identifiers: string[] } | null = null;
const userEmails = new Map<string, { at: number; emails: string[] }>();

async function clerk() {
  const { createClerkClient } = await import("@clerk/backend");
  return createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });
}

async function allowedIdentifiers(): Promise<string[]> {
  if (allowlist && Date.now() - allowlist.at < ALLOWLIST_TTL_MS) return allowlist.identifiers;
  const client = await clerk();
  const identifiers: string[] = [];
  for (let offset = 0; offset < 2000; offset += 100) {
    const page = await client.allowlistIdentifiers.getAllowlistIdentifierList({ limit: 100, offset });
    identifiers.push(...page.data.map((entry) => entry.identifier.trim().toLowerCase()));
    if (page.data.length < 100) break;
  }
  allowlist = { at: Date.now(), identifiers };
  return identifiers;
}

async function verifiedEmails(userId: string): Promise<string[]> {
  const cached = userEmails.get(userId);
  if (cached && Date.now() - cached.at < USER_TTL_MS) return cached.emails;
  const user = await (await clerk()).users.getUser(userId);
  const emails = user.emailAddresses
    .filter((e) => e.verification?.status === "verified")
    .map((e) => e.emailAddress.toLowerCase());
  userEmails.set(userId, { at: Date.now(), emails });
  return emails;
}

/** Matches exact emails, and domain entries written as "example.com", "@example.com" or "*@example.com". */
function matches(email: string, identifier: string) {
  if (identifier.includes("@") && !identifier.startsWith("@") && !identifier.startsWith("*@")) return email === identifier;
  const domain = identifier.replace(/^\*?@/, "");
  return email.endsWith(`@${domain}`);
}

export async function isAllowedUser(userId: string): Promise<boolean> {
  if (!process.env.CLERK_SECRET_KEY) return false;
  try {
    const [identifiers, emails] = await Promise.all([allowedIdentifiers(), verifiedEmails(userId)]);
    return emails.some((email) => identifiers.some((id) => matches(email, id)));
  } catch {
    return false; // fail closed
  }
}
