import { DecodedJWT } from "./types";

export function decodeJWT(token: string): DecodedJWT | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const header = JSON.parse(
      Buffer.from(parts[0], "base64url").toString("utf-8")
    );
    const payload = JSON.parse(
      Buffer.from(parts[1], "base64url").toString("utf-8")
    );

    return {
      header,
      payload,
      signature: parts[2],
      raw: token,
    };
  } catch {
    return null;
  }
}

export function isJWT(token: string): boolean {
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  try {
    JSON.parse(Buffer.from(parts[0], "base64url").toString("utf-8"));
    return true;
  } catch {
    return false;
  }
}
