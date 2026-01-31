import { NextRequest, NextResponse } from "next/server";
import { readConfig } from "@/lib/config-store";
import { getAuth0Client } from "@/lib/auth0-client";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const config = readConfig();
  if (!config) {
    return NextResponse.json({ error: "Not configured" }, { status: 400 });
  }

  const { connection } = (await request.json()) as { connection: string };

  // Get refresh token from SDK session
  const auth0 = getAuth0Client();
  const session = await auth0.getSession();
  if (!session) {
    return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  }

  const refreshToken = session.tokenSet?.refreshToken;
  if (!refreshToken) {
    return NextResponse.json(
      { error: "No refresh token in session. Make sure offline_access scope was requested." },
      { status: 400 }
    );
  }

  const tokenUrl = `https://${config.domain}/oauth/token`;
  const body = {
    grant_type:
      "urn:auth0:params:oauth:grant-type:token-exchange:federated-connection-access-token",
    client_id: config.clientId,
    client_secret: config.clientSecret,
    subject_token: refreshToken,
    subject_token_type: "urn:ietf:params:oauth:token-type:refresh_token",
    requested_token_type:
      "http://auth0.com/oauth/token-type/federated-connection-access-token",
    connection,
  };

  const requestInfo = {
    method: "POST",
    url: tokenUrl,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...body,
      client_secret: "••••••••",
      subject_token: `${refreshToken.slice(0, 10)}...`,
    }),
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
