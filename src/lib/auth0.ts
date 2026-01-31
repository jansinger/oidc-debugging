// Auth0 utility functions for manual OIDC flow implementation.
// We implement flows manually (instead of using the SDK middleware)
// to support dynamic config from file and to show every step to the user.

import crypto from "crypto";
import { readConfig } from "./config-store";

export function getAuthorizationUrl(params: {
  scope?: string;
  audience?: string;
  connection?: string;
  prompt?: string;
  state: string;
  codeVerifier: string;
  redirectUri: string;
}): string {
  const config = readConfig();
  if (!config) throw new Error("Not configured");

  const codeChallenge = crypto
    .createHash("sha256")
    .update(params.codeVerifier)
    .digest("base64url");

  const qs = new URLSearchParams({
    response_type: "code",
    client_id: config.clientId,
    redirect_uri: params.redirectUri,
    scope: params.scope || "openid profile email",
    state: params.state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
  });

  if (params.audience) qs.set("audience", params.audience);
  if (params.connection) qs.set("connection", params.connection);
  if (params.prompt) qs.set("prompt", params.prompt);

  return `https://${config.domain}/authorize?${qs.toString()}`;
}

export function generateCodeVerifier(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function generateState(): string {
  return crypto.randomBytes(16).toString("base64url");
}
