import { NextRequest, NextResponse } from "next/server";
import { readConfig } from "@/lib/config-store";
import { capturedFetch } from "@/lib/http-capture";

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

  const result = await capturedFetch(
    url,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${mgmtToken}`,
      },
      body: JSON.stringify(body),
    },
    { truncateHeaders: ["Authorization"] }
  );

  return NextResponse.json(result);
}
