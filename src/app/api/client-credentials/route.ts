import { NextRequest, NextResponse } from "next/server";
import { readConfig } from "@/lib/config-store";
import { capturedFetch } from "@/lib/http-capture";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const config = readConfig();
  if (!config) {
    return NextResponse.json({ error: "Not configured" }, { status: 400 });
  }

  const { audience, scope } = (await request.json()) as {
    audience?: string;
    scope?: string;
  };

  const tokenUrl = `https://${config.domain}/oauth/token`;
  const body = {
    grant_type: "client_credentials",
    client_id: config.clientId,
    client_secret: config.clientSecret,
    audience: audience || config.audience,
    ...(scope ? { scope } : {}),
  };

  const result = await capturedFetch(
    tokenUrl,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    { maskBodySecrets: { client_secret: config.clientSecret } }
  );

  return NextResponse.json(result);
}
