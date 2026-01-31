import { NextRequest, NextResponse } from "next/server";
import { readConfig } from "@/lib/config-store";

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

  const deviceCodeUrl = `https://${config.domain}/oauth/device/code`;
  const body = new URLSearchParams({
    client_id: config.clientId,
    scope: scope || "openid profile email",
    ...(audience ? { audience } : {}),
  });

  const requestInfo = {
    method: "POST",
    url: deviceCodeUrl,
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  };

  try {
    const res = await fetch(deviceCodeUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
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
