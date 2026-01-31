import { NextRequest, NextResponse } from "next/server";
import { readConfig } from "@/lib/config-store";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const config = readConfig();
  if (!config) {
    return NextResponse.json({ error: "Not configured" }, { status: 400 });
  }

  const { mgmtToken } = (await request.json()) as { mgmtToken: string };

  const url = `https://${config.domain}/api/v2/connections`;

  const requestInfo = {
    method: "GET",
    url,
    headers: {
      Authorization: `Bearer ${mgmtToken.slice(0, 10)}...`,
    },
  };

  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${mgmtToken}` },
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
