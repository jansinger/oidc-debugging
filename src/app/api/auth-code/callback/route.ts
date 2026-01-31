import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

const isProduction = process.env.NODE_ENV === "production";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const error = request.nextUrl.searchParams.get("error");
  const errorDescription = request.nextUrl.searchParams.get("error_description");

  const callbackParams = {
    code,
    state,
    error,
    error_description: errorDescription,
    all: Object.fromEntries(request.nextUrl.searchParams.entries()),
  };

  // Store callback params for display
  const cookieStore = await cookies();
  cookieStore.set("oidc_callback_params", JSON.stringify(callbackParams), {
    httpOnly: false, // readable by client
    secure: isProduction,
    sameSite: "lax",
    maxAge: 300,
    path: "/",
  });

  if (error) {
    return NextResponse.redirect(
      new URL(
        `/flows/auth-code?step=callback&error=${encodeURIComponent(error)}&error_description=${encodeURIComponent(errorDescription || "")}`,
        request.url
      )
    );
  }

  // Don't auto-exchange - redirect to the flow page so user can see callback params
  // and manually trigger the token exchange
  return NextResponse.redirect(
    new URL("/flows/auth-code?step=callback", request.url)
  );
}
