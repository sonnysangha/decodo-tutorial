import { localDev, vercelOidc } from "eve/channels/auth";
import { eveChannel } from "eve/channels/eve";
import { clerkAuth } from "../lib/clerk-auth";

// Signed-in users (Clerk session token from the browser), then the app's own server (Vercel OIDC),
// then local development. Each user only sees the chat sessions they created.
export default eveChannel({ auth: [clerkAuth("session_token"), vercelOidc(), localDev()] });
