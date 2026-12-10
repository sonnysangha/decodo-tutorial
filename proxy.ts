import { clerkMiddleware } from "@clerk/nextjs/server";

// Clerk reads the session on every page and API request; each route decides what to protect.
// /eve/* (agent + MCP) and /.well-known/* are excluded: they authenticate with bearer tokens.
export default clerkMiddleware();

export const config = {
  matcher: [
    "/((?!_next|eve/|\\.well-known/|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
