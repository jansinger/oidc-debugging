import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  getAuthorizationUrl,
  generateCodeVerifier,
  generateState,
} from "@/lib/auth0";

export const dynamic = "force-dynamic";

const isProduction = process.env.NODE_ENV === "production";

export async function POST(request: NextRequest) {
  const { scope, audience, connection, prompt } = (await request.json()) as {
    scope?: string;
    audience?: string;
    connection?: string;
    prompt?: string;
  };

  const codeVerifier = generateCodeVerifier();
  const state = generateState();
  const redirectUri = `${request.nextUrl.origin}/api/auth-code/callback`;

  const authorizeUrl = getAuthorizationUrl({
    scope,
    audience,
    connection,
    prompt,
    state,
    codeVerifier,
    redirectUri,
  });

  // Store PKCE verifier and state in cookies for the callback
  const cookieStore = await cookies();
  cookieStore.set("oidc_code_verifier", codeVerifier, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    maxAge: 300,
    path: "/",
  });
  cookieStore.set("oidc_state", state, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    maxAge: 300,
    path: "/",
  });

  return NextResponse.json({ authorizeUrl, state });
}
