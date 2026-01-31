import { NextRequest, NextResponse } from "next/server";
import { readConfig } from "@/lib/config-store";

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

  const requestInfo = {
    method: "POST",
    url: tokenUrl,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...body, client_secret: "••••••••" }),
  };

  try {
    const res = await fetch(tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const responseBody = await res.text();

    return NextResponse.json({
      request: requestInfo,
      response: { status: res.status, body: responseBody },
    });
  } catch (err) {
    return NextResponse.json({
      request: requestInfo,
      response: { status: 0, body: String(err) },
    });
  }
}
