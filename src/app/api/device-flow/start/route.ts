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

  const deviceCodeUrl = `https://${config.domain}/oauth/device/code`;
  const body = new URLSearchParams({
    client_id: config.clientId,
    scope: scope || "openid profile email",
    ...(audience ? { audience } : {}),
  });

  const result = await capturedFetch(deviceCodeUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  return NextResponse.json(result);
}
