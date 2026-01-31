import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { readConfig } from "@/lib/config-store";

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

  const requestInfo = {
    method: "POST",
    url: tokenUrl,
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body).toString(),
  };

  try {
    const res = await fetch(tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(body),
    });

    const responseBody = await res.text();

    // Clean up PKCE cookies
    cookieStore.delete("oidc_code_verifier");
    cookieStore.delete("oidc_state");

    return NextResponse.json({
      request: {
        ...requestInfo,
        // Mask the client secret in the displayed request
        body: requestInfo.body.replace(
          config.clientSecret,
          "••••••••"
        ),
      },
      response: { status: res.status, body: responseBody },
    });
  } catch (err) {
    return NextResponse.json({
      request: requestInfo,
      response: { status: 0, body: String(err) },
    });
  }
}
