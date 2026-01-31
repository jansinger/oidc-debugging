import { NextRequest, NextResponse } from "next/server";
import { readConfig, writeConfig } from "@/lib/config-store";
import { OIDCConfig } from "@/lib/types";

export const dynamic = "force-dynamic";

const VALID_APP_TYPES = ["spa", "regular_web", "machine_to_machine"] as const;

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

  if (body.appType && !VALID_APP_TYPES.includes(body.appType)) {
    return NextResponse.json(
      { error: "appType must be one of: spa, regular_web, machine_to_machine" },
      { status: 400 }
    );
  }

  if (!/^[\w.-]+\.auth0\.com$/.test(body.domain) && !/^[\w.-]+\.[\w.-]+$/.test(body.domain)) {
    return NextResponse.json(
      { error: "domain must be a valid hostname (e.g., dev-xxxxx.us.auth0.com)" },
      { status: 400 }
    );
  }

  writeConfig(body);
  return NextResponse.json({ success: true });
}
