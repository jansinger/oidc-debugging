import { NextRequest, NextResponse } from "next/server";
import { getAuth0Client } from "@/lib/auth0-client";
import { readConfig } from "@/lib/config-store";

// Proxy /me/* requests to Auth0 My Account API.
// Gets the user's access token from the SDK session and forwards the request.

async function handler(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const config = readConfig();
  if (!config) {
    return NextResponse.json({ error: "Not configured" }, { status: 400 });
  }

  const auth0 = getAuth0Client();

  // Get access token from the SDK session
  let accessToken: string;
  try {
    const tokenResponse = await auth0.getAccessToken();
    accessToken = tokenResponse.token;
  } catch {
    return NextResponse.json(
      { error: "No access token available. Please log in first." },
      { status: 401 }
    );
  }

  // Build the target URL on Auth0
  const { path } = await params;
  const targetPath = path.join("/");
  const targetUrl = new URL(
    `/me/${targetPath}`,
    `https://${config.domain}`
  );
  // Forward query parameters
  request.nextUrl.searchParams.forEach((value, key) => {
    targetUrl.searchParams.set(key, value);
  });

  // Forward the request
  const headers: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
  };

  const contentType = request.headers.get("content-type");
  if (contentType) {
    headers["Content-Type"] = contentType;
  }

  const fetchInit: RequestInit = {
    method: request.method,
    headers,
  };

  if (request.method !== "GET" && request.method !== "HEAD") {
    fetchInit.body = await request.text();
  }

  try {
    const res = await fetch(targetUrl.toString(), fetchInit);
    if (res.status === 204) {
      return new NextResponse(null, { status: 204 });
    }

    const body = await res.text();
    return new NextResponse(body, {
      status: res.status,
      headers: {
        "Content-Type": res.headers.get("content-type") || "application/json",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: `Proxy failed: ${err instanceof Error ? err.message : String(err)}` },
      { status: 502 }
    );
  }
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const DELETE = handler;
