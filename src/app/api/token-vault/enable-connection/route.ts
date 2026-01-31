import { NextRequest, NextResponse } from "next/server";
import { readConfig } from "@/lib/config-store";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const config = readConfig();
  if (!config) {
    return NextResponse.json({ error: "Not configured" }, { status: 400 });
  }

  const { mgmtToken, connectionId } = (await request.json()) as {
    mgmtToken: string;
    connectionId: string;
  };

  const url = `https://${config.domain}/api/v2/connections/${encodeURIComponent(connectionId)}`;
  const body = { connected_accounts: { active: true } };

  const requestInfo = {
    method: "PATCH",
    url,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${mgmtToken.slice(0, 10)}...`,
    },
    body: JSON.stringify(body),
  };

  try {
    const res = await fetch(url, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${mgmtToken}`,
      },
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
