import { NextRequest, NextResponse } from "next/server";
import { readConfig } from "@/lib/config-store";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const config = readConfig();
  if (!config) {
    return NextResponse.json({ error: "Not configured" }, { status: 400 });
  }

  const { device_code } = (await request.json()) as { device_code: string };

  const tokenUrl = `https://${config.domain}/oauth/token`;
  const body = new URLSearchParams({
    grant_type: "urn:ietf:params:oauth:grant-type:device_code",
    device_code,
    client_id: config.clientId,
  });

  const requestInfo = {
    method: "POST",
    url: tokenUrl,
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  };

  try {
    const res = await fetch(tokenUrl, {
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
