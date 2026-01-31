import type { HttpRequestInfo, HttpResponseInfo } from "./types";

interface CapturedFetchOptions {
  /** Secrets to mask with •••••••• in the displayed request */
  maskBodySecrets?: Record<string, string>;
  /** Headers to truncate (show first 10 chars + ...) in the displayed request */
  truncateHeaders?: string[];
}

interface CapturedFetchResult {
  request: HttpRequestInfo;
  response: HttpResponseInfo;
}

/**
 * Wraps a fetch call and captures both the request and response for display.
 * Returns a `{ request, response }` object with secrets masked in the request.
 */
export async function capturedFetch(
  url: string,
  init: RequestInit,
  options?: CapturedFetchOptions
): Promise<CapturedFetchResult> {
  const displayHeaders: Record<string, string> = {};
  const headers = init.headers as Record<string, string> | undefined;
  if (headers) {
    for (const [key, value] of Object.entries(headers)) {
      if (options?.truncateHeaders?.some((h) => h.toLowerCase() === key.toLowerCase())) {
        displayHeaders[key] = `${value.slice(0, 10)}...`;
      } else {
        displayHeaders[key] = value;
      }
    }
  }

  let displayBody = typeof init.body === "string" ? init.body : init.body?.toString();
  if (displayBody && options?.maskBodySecrets) {
    for (const [, secret] of Object.entries(options.maskBodySecrets)) {
      if (secret) {
        displayBody = displayBody.replaceAll(secret, "••••••••");
      }
    }
  }

  const requestInfo: HttpRequestInfo = {
    method: init.method || "GET",
    url,
    ...(Object.keys(displayHeaders).length > 0 ? { headers: displayHeaders } : {}),
    ...(displayBody ? { body: displayBody } : {}),
  };

  try {
    const res = await fetch(url, init);
    const responseBody = await res.text();

    return {
      request: requestInfo,
      response: { status: res.status, body: responseBody },
    };
  } catch (err) {
    return {
      request: requestInfo,
      response: { status: 0, body: String(err) },
    };
  }
}
