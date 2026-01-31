import { Auth0Client } from "@auth0/nextjs-auth0/server";
import { readConfig } from "./config-store";

if (process.env.NODE_ENV === "production" && !process.env.AUTH0_SECRET) {
  throw new Error(
    "AUTH0_SECRET environment variable is required in production. Generate one with: openssl rand -hex 32"
  );
}

let _client: Auth0Client | null = null;
let _configHash: string | null = null;

export function getAuth0Client(): Auth0Client {
  const config = readConfig();
  const hash = config
    ? `${config.domain}:${config.clientId}:${config.clientSecret}`
    : "";

  if (!_client || hash !== _configHash) {
    if (!config) {
      // Return a client with dummy values — will fail at runtime but won't crash on import
      _client = new Auth0Client({
        domain: "not-configured.auth0.com",
        clientId: "not-configured",
        clientSecret: "not-configured",
        appBaseUrl: process.env.APP_BASE_URL || "http://localhost:3000",
        secret: process.env.AUTH0_SECRET || "dev-secret-replace-me-with-32-bytes",
      });
    } else {
      _client = new Auth0Client({
        domain: config.domain,
        clientId: config.clientId,
        clientSecret: config.clientSecret,
        appBaseUrl: process.env.APP_BASE_URL || "http://localhost:3000",
        secret: process.env.AUTH0_SECRET || "dev-secret-replace-me-with-32-bytes",
        authorizationParameters: {
          scope: "openid profile email offline_access create:me:connected_accounts read:me:connected_accounts delete:me:connected_accounts",
          audience: `https://${config.domain}/me/`,
        },
      });
    }
    _configHash = hash;
  }

  return _client;
}
