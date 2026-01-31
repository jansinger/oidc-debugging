import { NextRequest, NextResponse } from "next/server";

// Proxy a test API call using an external provider access token.
// This avoids CORS issues when calling Google/GitHub/etc APIs from the browser.

export async function POST(request: NextRequest) {
  const { url, accessToken } = (await request.json()) as {
    url: string;
    accessToken: string;
  };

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
