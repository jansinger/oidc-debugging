import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { readConfig } from "@/lib/config-store";
import { capturedFetch } from "@/lib/http-capture";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const config = readConfig();
  if (!config) {
    return NextResponse.json({ error: "Not configured" }, { status: 400 });
  }

  const { code } = (await request.json()) as { code: string };

  const cookieStore = await cookies();
  const codeVerifier = cookieStore.get("oidc_code_verifier")?.value;

  if (!codeVerifier) {
    return NextResponse.json(
      { error: "No code verifier found. Session may have expired." },
      { status: 400 }
    );
  }

  const tokenUrl = `https://${config.domain}/oauth/token`;
  const body: Record<string, string> = {
    grant_type: "authorization_code",
    client_id: config.clientId,
    code,
    redirect_uri: `${process.env.APP_BASE_URL || "http://localhost:3000"}/api/auth-code/callback`,
    code_verifier: codeVerifier,
  };

  if (config.clientSecret) {
    body.client_secret = config.clientSecret;
  }

  const result = await capturedFetch(
    tokenUrl,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(body),
    },
    { maskBodySecrets: { client_secret: config.clientSecret } }
  );

  // Clean up PKCE cookies
  cookieStore.delete("oidc_code_verifier");
  cookieStore.delete("oidc_state");

  return NextResponse.json(result);
}
