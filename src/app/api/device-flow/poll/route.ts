import { NextRequest, NextResponse } from "next/server";
import { readConfig } from "@/lib/config-store";
import { capturedFetch } from "@/lib/http-capture";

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

  const result = await capturedFetch(tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  return NextResponse.json(result);
}
