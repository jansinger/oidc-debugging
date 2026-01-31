import { NextRequest } from "next/server";
import { getAuth0Client } from "@/lib/auth0-client";

// Handle all /auth/* routes via the Auth0 SDK middleware.
// Running as an API route instead of proxy/middleware so we can use
// Node.js runtime and read config from the filesystem.

async function handler(request: NextRequest) {
  const auth0 = getAuth0Client();
  return auth0.middleware(request);
}

export const GET = handler;
export const POST = handler;
