import { NextRequest, NextResponse } from "next/server";
import { readConfig, writeConfig } from "@/lib/config-store";
import { OIDCConfig } from "@/lib/types";

export async function GET() {
  const config = readConfig();
  if (!config) {
    return NextResponse.json({ configured: false }, { status: 404 });
  }
  return NextResponse.json({
    configured: true,
    config: {
      ...config,
      clientSecret: config.clientSecret ? "••••••••" : "",
    },
  });
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as OIDCConfig;

  if (!body.domain || !body.clientId) {
    return NextResponse.json(
      { error: "domain and clientId are required" },
      { status: 400 }
    );
  }

  writeConfig(body);
  return NextResponse.json({ success: true });
}
