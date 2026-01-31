import { NextRequest, NextResponse } from "next/server";
import { readConfig } from "@/lib/config-store";
import { capturedFetch } from "@/lib/http-capture";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const config = readConfig();
  if (!config) {
    return NextResponse.json({ error: "Not configured" }, { status: 400 });
  }

  const { clientId, clientSecret } = (await request.json()) as {
    clientId: string;
    clientSecret: string;
  };

  const tokenUrl = `https://${config.domain}/oauth/token`;
  const body = {
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret,
    audience: `https://${config.domain}/api/v2/`,
  };

  const result = await capturedFetch(
    tokenUrl,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    { maskBodySecrets: { client_secret: clientSecret } }
  );

  return NextResponse.json(result);
}
