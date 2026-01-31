import { NextRequest, NextResponse } from "next/server";

// Proxy a test API call using an external provider access token.
// This avoids CORS issues when calling Google/GitHub/etc APIs from the browser.

export const dynamic = "force-dynamic";

const ALLOWED_HOSTS = [
  "www.googleapis.com",
  "gmail.googleapis.com",
  "api.github.com",
  "graph.microsoft.com",
  "slack.com",
  "api.dropboxapi.com",
  "api.atlassian.com",
];

export async function POST(request: NextRequest) {
  const { url, accessToken } = (await request.json()) as {
    url: string;
    accessToken: string;
  };

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return NextResponse.json(
      { error: "Invalid URL" },
      { status: 400 }
    );
  }

  if (!ALLOWED_HOSTS.some((host) => parsed.hostname === host || parsed.hostname.endsWith(`.${host}`))) {
    return NextResponse.json(
      { error: `Host not allowed: ${parsed.hostname}. Allowed: ${ALLOWED_HOSTS.join(", ")}` },
      { status: 403 }
    );
  }

  const requestInfo = {
    method: "GET",
    url,
    headers: {
      Authorization: `Bearer ${accessToken.slice(0, 10)}...`,
    },
  };

  try {
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
      },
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
