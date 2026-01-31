"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { useConfig } from "@/hooks/use-config";
import { HttpRequestInfo, HttpResponseInfo } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select as ShadSelect,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { HttpRequestDisplay } from "@/components/http-request-display";
import { HttpResponseDisplay } from "@/components/http-response-display";
import { TokenInspector } from "@/components/token-inspector";
import { CodeBlock } from "@/components/code-block";
import Link from "next/link";

interface ApiResult {
  request: HttpRequestInfo;
  response: HttpResponseInfo;
}

interface ConnectionInfo {
  id: string;
  name: string;
  strategy: string;
  enabled_clients?: string[];
  connected_accounts?: { active?: boolean };
}

interface SessionInfo {
  user: Record<string, unknown>;
  accessToken?: string;
  refreshToken?: string;
}

// Common external scopes per connection strategy
const SCOPE_PRESETS: Record<string, { label: string; scope: string; required?: boolean }[]> = {
  "google-oauth2": [
    { label: "Profile", scope: "https://www.googleapis.com/auth/userinfo.profile", required: true },
    { label: "Email", scope: "https://www.googleapis.com/auth/userinfo.email", required: true },
    { label: "Calendar", scope: "https://www.googleapis.com/auth/calendar" },
    { label: "Calendar (read)", scope: "https://www.googleapis.com/auth/calendar.readonly" },
    { label: "Gmail", scope: "https://www.googleapis.com/auth/gmail.modify" },
    { label: "Gmail (read)", scope: "https://www.googleapis.com/auth/gmail.readonly" },
    { label: "Gmail (send)", scope: "https://www.googleapis.com/auth/gmail.send" },
    { label: "Drive", scope: "https://www.googleapis.com/auth/drive" },
    { label: "Drive (read)", scope: "https://www.googleapis.com/auth/drive.readonly" },
    { label: "Contacts (read)", scope: "https://www.googleapis.com/auth/contacts.readonly" },
    { label: "Sheets", scope: "https://www.googleapis.com/auth/spreadsheets" },
    { label: "YouTube (read)", scope: "https://www.googleapis.com/auth/youtube.readonly" },
  ],
  github: [
    { label: "Repos", scope: "repo" },
    { label: "Repos (public)", scope: "public_repo" },
    { label: "Gists", scope: "gist" },
    { label: "User", scope: "user" },
    { label: "User (email)", scope: "user:email" },
    { label: "Notifications", scope: "notifications" },
    { label: "Workflow", scope: "workflow" },
    { label: "Read Org", scope: "read:org" },
  ],
  windowslive: [
    { label: "Mail (read)", scope: "Mail.Read" },
    { label: "Mail (send)", scope: "Mail.Send" },
    { label: "Calendar (read)", scope: "Calendars.Read" },
    { label: "Calendar (read/write)", scope: "Calendars.ReadWrite" },
    { label: "Contacts (read)", scope: "Contacts.Read" },
    { label: "OneDrive (files read)", scope: "Files.Read" },
    { label: "OneDrive (files read/write)", scope: "Files.ReadWrite" },
    { label: "User (read)", scope: "User.Read" },
  ],
  slack: [
    { label: "Channels (read)", scope: "channels:read" },
    { label: "Channels (history)", scope: "channels:history" },
    { label: "Chat (write)", scope: "chat:write" },
    { label: "Users (read)", scope: "users:read" },
    { label: "Users (email)", scope: "users:read.email" },
    { label: "Files (read)", scope: "files:read" },
  ],
  dropbox: [
    { label: "Files (full)", scope: "files.content.write" },
    { label: "Files (read)", scope: "files.content.read" },
    { label: "Account", scope: "account_info.read" },
    { label: "Sharing", scope: "sharing.write" },
  ],
};

// Test API calls per strategy to verify the external token works
const TEST_API_PRESETS: Record<string, { label: string; url: string; description: string }[]> = {
  "google-oauth2": [
    { label: "Calendar Events", url: "https://www.googleapis.com/calendar/v3/calendars/primary/events?maxResults=5&orderBy=startTime&singleEvents=true&timeMin={now}", description: "List next 5 calendar events" },
    { label: "Gmail Messages", url: "https://www.googleapis.com/gmail/v1/users/me/messages?maxResults=5", description: "List 5 recent email message IDs" },
    { label: "Gmail Labels", url: "https://www.googleapis.com/gmail/v1/users/me/labels", description: "List Gmail labels" },
    { label: "Drive Files", url: "https://www.googleapis.com/drive/v3/files?pageSize=5", description: "List 5 recent Drive files" },
    { label: "Contacts", url: "https://people.googleapis.com/v1/people/me/connections?personFields=names,emailAddresses&pageSize=5", description: "List 5 contacts" },
    { label: "User Info", url: "https://www.googleapis.com/oauth2/v2/userinfo", description: "Get user profile info" },
  ],
  github: [
    { label: "User Profile", url: "https://api.github.com/user", description: "Get authenticated user profile" },
    { label: "Repositories", url: "https://api.github.com/user/repos?per_page=5&sort=updated", description: "List 5 recent repos" },
    { label: "Notifications", url: "https://api.github.com/notifications?per_page=5", description: "List 5 recent notifications" },
    { label: "Gists", url: "https://api.github.com/gists?per_page=5", description: "List 5 recent gists" },
  ],
  windowslive: [
    { label: "Mail", url: "https://graph.microsoft.com/v1.0/me/messages?$top=5", description: "List 5 recent emails" },
    { label: "Calendar Events", url: "https://graph.microsoft.com/v1.0/me/events?$top=5", description: "List 5 calendar events" },
    { label: "Contacts", url: "https://graph.microsoft.com/v1.0/me/contacts?$top=5", description: "List 5 contacts" },
    { label: "OneDrive Files", url: "https://graph.microsoft.com/v1.0/me/drive/root/children?$top=5", description: "List 5 OneDrive files" },
    { label: "User Profile", url: "https://graph.microsoft.com/v1.0/me", description: "Get user profile" },
  ],
};

// --- Storage helpers for Management API credentials ---
function loadMgmtCredentials(): { clientId: string; clientSecret: string } {
  try {
    const raw = localStorage.getItem("oidc_mgmt_credentials");
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return { clientId: "", clientSecret: "" };
}

function saveMgmtCredentials(clientId: string, clientSecret: string) {
  localStorage.setItem(
    "oidc_mgmt_credentials",
    JSON.stringify({ clientId, clientSecret })
  );
}

export default function TokenVaultPage() {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading...</p>}>
      <TokenVaultContent />
    </Suspense>
  );
}

function TokenVaultContent() {
  const { config, isConfigured } = useConfig();
  const searchParams = useSearchParams();

  // Step 1: Management API
  const [mgmtClientId, setMgmtClientId] = useState("");
  const [mgmtClientSecret, setMgmtClientSecret] = useState("");
  const [mgmtToken, setMgmtToken] = useState<string | null>(null);
  const [mgmtTokenResult, setMgmtTokenResult] = useState<ApiResult | null>(null);
  const [mgmtLoading, setMgmtLoading] = useState(false);

  // Step 2: Connections
  const [connections, setConnections] = useState<ConnectionInfo[]>([]);
  const [connectionsResult, setConnectionsResult] = useState<ApiResult | null>(null);
  const [connectionsLoading, setConnectionsLoading] = useState(false);
  const [enableResult, setEnableResult] = useState<ApiResult | null>(null);

  // Step 3: User session (via SDK)
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);

  // Step 4: Connected accounts (My Account API)
  const [connectedAccounts, setConnectedAccounts] = useState<unknown[] | null>(null);
  const [connectedAccountsLoading, setConnectedAccountsLoading] = useState(false);
  const [connectedAccountsError, setConnectedAccountsError] = useState<string | null>(null);
  const [connectedAccountsResult, setConnectedAccountsResult] = useState<ApiResult | null>(null);

  // Step 4b: Disconnect
  const [disconnectResult, setDisconnectResult] = useState<ApiResult | null>(null);

  // Step 5: Connect account
  const [selectedConnection, setSelectedConnection] = useState("");
  const [connectScopes, setConnectScopes] = useState("");
  const [connectLoading, setConnectLoading] = useState(false);
  const [connectResult, setConnectResult] = useState<ApiResult | null>(null);

  // Step 6: Token exchange
  const [exchangeConnection, setExchangeConnection] = useState("");
  const [exchangeResult, setExchangeResult] = useState<ApiResult | null>(null);
  const [exchangeLoading, setExchangeLoading] = useState(false);

  // Step 7: Test external token
  const [testApiUrl, setTestApiUrl] = useState("");
  const [testApiResult, setTestApiResult] = useState<ApiResult | null>(null);
  const [testApiLoading, setTestApiLoading] = useState(false);

  // Load mgmt credentials from localStorage
  useEffect(() => {
    const creds = loadMgmtCredentials();
    setMgmtClientId(creds.clientId);
    setMgmtClientSecret(creds.clientSecret);
  }, []);

  // Restore state after Connected Accounts redirect
  useEffect(() => {
    const saved = sessionStorage.getItem("oidc_token_vault_state");
    if (saved) {
      try {
        const state = JSON.parse(saved);
        if (state.mgmtToken) setMgmtToken(state.mgmtToken);
        if (state.connections) setConnections(state.connections);
      } catch {
        // ignore
      }
    }
  }, []);

  // Check SDK session on mount
  const checkSession = useCallback(async () => {
    setSessionLoading(true);
    try {
      const res = await fetch("/auth/profile");
      if (res.ok) {
        const user = await res.json();
        // Also get access token
        const tokenRes = await fetch("/auth/access-token");
        let accessToken: string | undefined;
        let refreshToken: string | undefined;
        if (tokenRes.ok) {
          const tokenData = await tokenRes.json();
          accessToken = tokenData.token || tokenData.accessToken || tokenData.access_token;
          refreshToken = tokenData.refreshToken || tokenData.refresh_token;
        }
        setSession({ user, accessToken, refreshToken });
      } else {
        setSession(null);
      }
    } catch {
      setSession(null);
    } finally {
      setSessionLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  // Handle return from Connected Accounts flow
  useEffect(() => {
    const connectCode = searchParams.get("code") || searchParams.get("connect_code");
    const state = searchParams.get("state");
    if (!connectCode || !state || !config) return;

    const authSession = sessionStorage.getItem("oidc_connect_auth_session");
    if (!authSession) return;

    const targetUrl = `https://${config.domain}/me/v1/connected-accounts/complete`;
    const requestBody = {
      auth_session: authSession,
      connect_code: connectCode,
      redirect_uri: `${window.location.origin}/flows/token-vault`,
    };

    (async () => {
      try {
        const res = await fetch("/me/v1/connected-accounts/complete", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            scope: "create:me:connected_accounts",
          },
          body: JSON.stringify(requestBody),
        });

        const data = await res.text();
        setConnectResult({
          request: {
            method: "POST",
            url: targetUrl,
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer <my-account-api-access-token>",
              scope: "create:me:connected_accounts",
            },
            body: JSON.stringify(
              { ...requestBody, auth_session: authSession.slice(0, 10) + "..." },
              null,
              2
            ),
          },
          response: { status: res.status, body: data },
        });

        if (res.ok) {
          sessionStorage.removeItem("oidc_connect_auth_session");
          sessionStorage.removeItem("oidc_connect_state");
        }
        window.history.replaceState({}, "", "/flows/token-vault");
      } catch (err) {
        setConnectResult({
          request: {
            method: "POST",
            url: targetUrl,
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer <my-account-api-access-token>",
            },
            body: JSON.stringify(requestBody, null, 2),
          },
          response: { status: 0, body: String(err) },
        });
      }
    })();
  }, [searchParams, config]);

  if (!isConfigured) {
    return (
      <p className="text-muted-foreground">
        Please <Link href="/config" className="underline">configure settings</Link> first.
      </p>
    );
  }

  // --- Step 1: Get Management API Token ---
  const handleGetMgmtToken = async () => {
    setMgmtLoading(true);
    saveMgmtCredentials(mgmtClientId, mgmtClientSecret);
    try {
      const res = await fetch("/api/token-vault/mgmt-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId: mgmtClientId, clientSecret: mgmtClientSecret }),
      });
      const data = await res.json();
      setMgmtTokenResult(data);
      try {
        const parsed = JSON.parse(data.response.body);
        if (parsed.access_token) {
          setMgmtToken(parsed.access_token);
        }
      } catch {
        // ignore parse error
      }
    } finally {
      setMgmtLoading(false);
    }
  };

  // --- Step 2: Fetch Connections ---
  const handleFetchConnections = async () => {
    if (!mgmtToken) return;
    setConnectionsLoading(true);
    try {
      const res = await fetch("/api/token-vault/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mgmtToken }),
      });
      const data = await res.json();
      setConnectionsResult(data);
      try {
        const parsed = JSON.parse(data.response.body);
        if (Array.isArray(parsed)) {
          setConnections(parsed);
        }
      } catch {
        // ignore
      }
    } finally {
      setConnectionsLoading(false);
    }
  };

  // --- Step 2b: Enable Token Vault on a connection ---
  const handleEnableTokenVault = async (connectionId: string) => {
    if (!mgmtToken) return;
    const res = await fetch("/api/token-vault/enable-connection", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mgmtToken, connectionId }),
    });
    const data = await res.json();
    setEnableResult(data);
    if (data.response?.status >= 200 && data.response?.status < 300) {
      setConnections((prev) =>
        prev.map((c) =>
          c.id === connectionId
            ? { ...c, connected_accounts: { active: true } }
            : c
        )
      );
    }
  };

  // --- Step 3: Login via SDK ---
  const handleLogin = () => {
    sessionStorage.setItem(
      "oidc_token_vault_state",
      JSON.stringify({ mgmtToken, connections })
    );
    window.location.href = "/auth/login?returnTo=/flows/token-vault";
  };

  const handleLogout = () => {
    window.location.href = "/auth/logout?returnTo=/flows/token-vault";
  };

  // --- Step 4: Fetch Connected Accounts (My Account API) ---
  const handleFetchConnectedAccounts = async () => {
    if (!config) return;
    setConnectedAccountsLoading(true);
    setConnectedAccountsError(null);
    setConnectedAccountsResult(null);

    const targetUrl = `https://${config.domain}/me/v1/connected-accounts/accounts`;

    try {
      const res = await fetch("/me/v1/connected-accounts/accounts", {
        headers: { scope: "read:me:connected_accounts" },
      });

      const text = await res.text();

      setConnectedAccountsResult({
        request: {
          method: "GET",
          url: targetUrl,
          headers: {
            Authorization: "Bearer <my-account-api-access-token>",
            scope: "read:me:connected_accounts",
          },
        },
        response: { status: res.status, body: text },
      });

      if (res.ok) {
        try {
          const data = JSON.parse(text);
          setConnectedAccounts(Array.isArray(data) ? data : data.accounts || []);
        } catch {
          setConnectedAccounts([]);
          setConnectedAccountsError(`Invalid JSON response: ${text.slice(0, 200)}`);
        }
      } else {
        setConnectedAccounts([]);
        setConnectedAccountsError(`${res.status}: ${text}`);
      }
    } catch (err) {
      setConnectedAccounts([]);
      const errMsg = err instanceof Error ? err.message : String(err);
      setConnectedAccountsError(
        `Fetch failed: ${errMsg}. Check that the My Account API is enabled and the application has a client grant for ${config.domain}/me/.`
      );
      setConnectedAccountsResult({
        request: {
          method: "GET",
          url: targetUrl,
          headers: {
            Authorization: "Bearer <my-account-api-access-token>",
            scope: "read:me:connected_accounts",
          },
        },
        response: { status: 0, body: errMsg },
      });
    } finally {
      setConnectedAccountsLoading(false);
    }
  };

  // --- Step 4b: Disconnect Account ---
  const handleDisconnect = async (accountId: string) => {
    if (!config) return;
    const targetUrl = `https://${config.domain}/me/v1/connected-accounts/accounts/${accountId}`;
    try {
      const res = await fetch(`/me/v1/connected-accounts/accounts/${accountId}`, {
        method: "DELETE",
        headers: { scope: "delete:me:connected_accounts" },
      });
      const text = await res.text();
      setDisconnectResult({
        request: {
          method: "DELETE",
          url: targetUrl,
          headers: {
            Authorization: "Bearer <my-account-api-access-token>",
            scope: "delete:me:connected_accounts",
          },
        },
        response: { status: res.status, body: text || "(empty)" },
      });
      if (res.ok || res.status === 204) {
        setConnectedAccounts((prev) =>
          prev ? prev.filter((a) => (a as Record<string, unknown>).id !== accountId) : prev
        );
      }
    } catch (err) {
      setDisconnectResult({
        request: {
          method: "DELETE",
          url: targetUrl,
          headers: {
            Authorization: "Bearer <my-account-api-access-token>",
          },
        },
        response: { status: 0, body: String(err) },
      });
    }
  };

  // --- Step 5: Connect Account ---
  const handleConnectAccount = async () => {
    if (!selectedConnection || !config) return;
    setConnectLoading(true);

    sessionStorage.setItem(
      "oidc_token_vault_state",
      JSON.stringify({ mgmtToken, connections })
    );

    const targetUrl = `https://${config.domain}/me/v1/connected-accounts/connect`;

    try {
      const state = crypto.randomUUID();
      sessionStorage.setItem("oidc_connect_state", state);

      const requestBody = {
        connection: selectedConnection,
        redirect_uri: `${window.location.origin}/flows/token-vault`,
        state,
        ...(connectScopes ? { scopes: connectScopes.split(" ").filter(Boolean) } : {}),
      };

      const res = await fetch("/me/v1/connected-accounts/connect", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          scope: "create:me:connected_accounts",
        },
        body: JSON.stringify(requestBody),
      });

      const text = await res.text();

      setConnectResult({
        request: {
          method: "POST",
          url: targetUrl,
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer <my-account-api-access-token>",
            scope: "create:me:connected_accounts",
          },
          body: JSON.stringify(requestBody, null, 2),
        },
        response: { status: res.status, body: text },
      });

      if (!res.ok) {
        setConnectLoading(false);
        return;
      }

      const data = JSON.parse(text);
      sessionStorage.setItem("oidc_connect_auth_session", data.auth_session);

      const connectUrl = new URL(data.connect_uri);
      if (data.connect_params?.ticket) {
        connectUrl.searchParams.set("ticket", data.connect_params.ticket);
      }
      window.location.href = connectUrl.toString();
    } catch (err) {
      setConnectResult({
        request: {
          method: "POST",
          url: targetUrl,
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer <my-account-api-access-token>",
          },
          body: JSON.stringify({ connection: selectedConnection }),
        },
        response: { status: 0, body: String(err) },
      });
      setConnectLoading(false);
    }
  };


  // --- Step 6: Token Exchange ---
  const handleTokenExchange = async () => {
    if (!exchangeConnection) return;
    setExchangeLoading(true);
    try {
      const res = await fetch("/api/token-vault/exchange", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ connection: exchangeConnection }),
      });
      const data = await res.json();
      setExchangeResult(data);
    } finally {
      setExchangeLoading(false);
    }
  };

  // --- Step 7: Test External Token ---
  const handleTestApi = async () => {
    if (!testApiUrl || !exchangeTokenData?.access_token) return;
    setTestApiLoading(true);
    setTestApiResult(null);
    // Replace {now} placeholder with current ISO time
    const url = testApiUrl.replace("{now}", new Date().toISOString());
    try {
      const res = await fetch("/api/token-vault/test-api", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, accessToken: exchangeTokenData.access_token }),
      });
      const data = await res.json();
      setTestApiResult(data);
    } finally {
      setTestApiLoading(false);
    }
  };

  const userId = session?.user?.sub as string | undefined;

  const exchangeTokenData = (() => {
    if (!exchangeResult) return null;
    try {
      return JSON.parse(exchangeResult.response.body);
    } catch {
      return null;
    }
  })();

  // Build the authorize URL preview that the SDK issues for login
  const buildAuthorizePreview = () => {
    if (!config) return "";
    const params = new URLSearchParams({
      response_type: "code",
      client_id: config.clientId,
      redirect_uri: `${window.location.origin}/auth/callback`,
      scope: "openid profile email offline_access create:me:connected_accounts read:me:connected_accounts delete:me:connected_accounts",
      audience: `https://${config.domain}/me/`,
      code_challenge: "<generated-S256>",
      code_challenge_method: "S256",
      state: "<random>",
      nonce: "<random>",
    });
    return `https://${config.domain}/authorize?${decodeURIComponent(params.toString())}`;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Token Vault</h1>
        <p className="text-muted-foreground">
          Debug Auth0 Token Vault: manage federated connections, connect external accounts, and exchange tokens.
          Every step shows the underlying HTTP requests as cURL commands.
        </p>
      </div>

      {/* Setup Guide */}
      <Card>
        <CardHeader>
          <details className="group">
            <summary className="flex cursor-pointer items-center gap-2 list-none">
              <CardTitle className="text-base">Setup Guide</CardTitle>
              <span className="text-xs text-muted-foreground group-open:hidden">Click to expand</span>
            </summary>
            <div className="mt-4 space-y-6 text-sm">
              {/* 1. Auth0 Application */}
              <div className="space-y-2">
                <p className="font-semibold">1. Auth0 Application</p>
                <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                  <li>Create a <strong>Regular Web Application</strong> in the Auth0 Dashboard (or use an existing one).</li>
                  <li>Under <strong>Settings &gt; Allowed Callback URLs</strong>, add:<br />
                    <code className="text-xs">http://localhost:3000/auth/callback, http://localhost:3000/flows/token-vault</code>
                  </li>
                  <li>Under <strong>Settings &gt; Allowed Logout URLs</strong>, add:<br />
                    <code className="text-xs">http://localhost:3000/flows/token-vault</code>
                  </li>
                  <li>Under <strong>Advanced Settings &gt; Grant Types</strong>, enable:
                    <ul className="list-disc pl-5 mt-1">
                      <li>Authorization Code</li>
                      <li>Refresh Token</li>
                      <li><strong>Token Exchange for Federated Connection Access Token</strong></li>
                    </ul>
                  </li>
                </ul>
              </div>

              {/* 2. My Account API */}
              <div className="space-y-2">
                <p className="font-semibold">2. Activate My Account API</p>
                <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                  <li>Go to <strong>Applications &gt; APIs</strong> and click <strong>Activate</strong> on the My Account API banner.</li>
                  <li>Select <strong>Auth0 My Account API</strong>, open the <strong>Applications</strong> tab, and toggle your app on.</li>
                  <li>In the dropdown next to the toggle, select the Connected Accounts scopes:<br />
                    <code className="text-xs">create:me:connected_accounts</code>, <code className="text-xs">read:me:connected_accounts</code>, <code className="text-xs">delete:me:connected_accounts</code>
                  </li>
                  <li><em>(Optional)</em> Under <strong>Multi-Resource Refresh Token</strong>, enable the MRRT toggle for the My Account API. This allows a single refresh token to work for both your app and the My Account API, but Connected Accounts works without it.</li>
                </ul>
              </div>

              {/* 3. Google OAuth Client */}
              <div className="space-y-2">
                <p className="font-semibold">3. Create Google OAuth Client</p>
                <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                  <li>Go to <strong>Google Cloud Console &gt; APIs &amp; Services &gt; Credentials</strong>.</li>
                  <li>Create an <strong>OAuth 2.0 Client ID</strong> (Web application type). <em>API keys and service accounts will not work.</em></li>
                  <li>Add <strong>Authorized redirect URI</strong>:<br />
                    <code className="text-xs">https://YOUR_AUTH0_DOMAIN.auth0.com/login/callback</code>
                  </li>
                </ul>
              </div>

              {/* 4. Enable Google APIs */}
              <div className="space-y-2">
                <p className="font-semibold">4. Enable Google APIs</p>
                <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                  <li>In <strong>APIs &amp; Services &gt; Library</strong>, enable the APIs you plan to use:</li>
                  <li>Google Calendar API, Gmail API, Google Drive API, Google Sheets API, Google People API, YouTube Data API (as needed)</li>
                </ul>
              </div>

              {/* 5. Social Connection + Token Vault */}
              <div className="space-y-2">
                <p className="font-semibold">5. Configure Social Connection &amp; Enable Token Vault</p>
                <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                  <li>Go to <strong>Authentication &gt; Social</strong> and select (or create) the <strong>Google / Gmail</strong> connection.</li>
                  <li>Paste the <strong>Client ID</strong> and <strong>Client Secret</strong> from the Google OAuth client.</li>
                  <li>Under <strong>Purpose</strong>, enable <strong>Connected Accounts for Token Vault</strong>. This is what activates Token Vault on the connection.</li>
                  <li>Enable <code className="text-xs">offline_access</code> so Auth0 can refresh Google tokens.</li>
                  <li>Toggle the connection on for your application under <strong>Applications</strong>.</li>
                  <li>Alternatively, you can enable Token Vault on any connection using <strong>Step 2</strong> of this tool via the Management API.</li>
                </ul>
              </div>

              <p className="text-xs text-muted-foreground pt-2 border-t">
                Docs:{" "}
                <a href="https://auth0.com/docs/secure/call-apis-on-users-behalf/token-vault/connected-accounts-for-token-vault" target="_blank" rel="noopener noreferrer" className="underline">Connected Accounts for Token Vault</a>
                {" · "}
                <a href="https://auth0.com/docs/manage-users/my-account-api" target="_blank" rel="noopener noreferrer" className="underline">My Account API</a>
                {" · "}
                <a href="https://auth0.com/docs/get-started/applications/application-grant-types" target="_blank" rel="noopener noreferrer" className="underline">Application Grant Types</a>
              </p>
            </div>
          </details>
        </CardHeader>
      </Card>

      {/* Step 1: Management API Setup */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant={mgmtToken ? "secondary" : "default"}>1</Badge>
            <CardTitle>Management API Setup</CardTitle>
          </div>
          <CardDescription>
            Enter your Management API application credentials to inspect tenant configuration.
            These are separate from your app credentials.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Management API Client ID</Label>
              <Input
                value={mgmtClientId}
                onChange={(e) => setMgmtClientId(e.target.value)}
                placeholder="Management API Client ID"
              />
            </div>
            <div className="space-y-2">
              <Label>Management API Client Secret</Label>
              <Input
                type="password"
                value={mgmtClientSecret}
                onChange={(e) => setMgmtClientSecret(e.target.value)}
                placeholder="Management API Client Secret"
              />
            </div>
          </div>
          <Button
            onClick={handleGetMgmtToken}
            disabled={!mgmtClientId || !mgmtClientSecret || mgmtLoading}
          >
            {mgmtLoading ? "Fetching..." : "Get Management API Token"}
          </Button>
          {mgmtToken && <Badge variant="secondary">Token acquired</Badge>}
          {mgmtTokenResult && (
            <div className="space-y-4">
              <HttpRequestDisplay request={mgmtTokenResult.request} title="Request" />
              <HttpResponseDisplay response={mgmtTokenResult.response} title="Response" />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Step 2: Tenant Connections */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant={connections.length > 0 ? "secondary" : mgmtToken ? "default" : "outline"}>2</Badge>
            <CardTitle>Tenant Connections</CardTitle>
          </div>
          <CardDescription>
            List all connections configured on your Auth0 tenant. Connections with Token Vault enabled
            can be used for federated token exchange.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            onClick={handleFetchConnections}
            disabled={!mgmtToken || connectionsLoading}
          >
            {connectionsLoading ? "Loading..." : "Fetch Connections"}
          </Button>
          {connections.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 pr-4">Name</th>
                    <th className="text-left py-2 pr-4">Strategy</th>
                    <th className="text-left py-2 pr-4">Token Vault</th>
                    <th className="text-left py-2">ID</th>
                  </tr>
                </thead>
                <tbody>
                  {connections.map((c) => (
                    <tr key={c.id} className="border-b">
                      <td className="py-2 pr-4 font-mono text-xs">{c.name}</td>
                      <td className="py-2 pr-4">
                        <Badge variant="outline">{c.strategy}</Badge>
                      </td>
                      <td className="py-2 pr-4">
                        {c.connected_accounts?.active ? (
                          <Badge variant="default">Enabled</Badge>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEnableTokenVault(c.id)}
                          >
                            Enable
                          </Button>
                        )}
                      </td>
                      <td className="py-2 font-mono text-xs text-muted-foreground">{c.id}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {connectionsResult && (
            <div className="space-y-4">
              <HttpRequestDisplay request={connectionsResult.request} title="List Connections Request" />
              <HttpResponseDisplay response={connectionsResult.response} title="List Connections Response" />
            </div>
          )}
          {enableResult && (
            <div className="space-y-4">
              <HttpRequestDisplay request={enableResult.request} title="Enable Token Vault Request" />
              <HttpResponseDisplay response={enableResult.response} title="Enable Token Vault Response" />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Step 3: User Login */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant={session ? "secondary" : "default"}>3</Badge>
            <CardTitle>User Login</CardTitle>
          </div>
          <CardDescription>
            Log in via the Auth0 SDK. The SDK performs an Authorization Code + PKCE flow
            requesting the My Account API audience and offline_access for a refresh token.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {sessionLoading ? (
            <p className="text-sm text-muted-foreground">Checking session...</p>
          ) : session ? (
            <>
              <div className="flex items-center gap-2">
                <Badge variant="secondary">Logged in</Badge>
                <span className="text-sm font-mono">
                  {(session.user.name as string) || (session.user.email as string) || userId}
                </span>
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  Logout
                </Button>
              </div>
              <CodeBlock
                content={JSON.stringify(session.user, null, 2)}
                title="User Profile (/auth/profile)"
              />
              {session.accessToken && (
                <TokenInspector token={session.accessToken} label="Access Token (My Account API)" />
              )}
            </>
          ) : (
            <Button onClick={handleLogin}>Login with Auth0</Button>
          )}

          {/* Show the underlying SDK requests as cURL */}
          {config && (
            <div className="space-y-4 border-t pt-4">
              <p className="text-sm font-medium">Underlying SDK Requests</p>
              <p className="text-xs text-muted-foreground">
                The Auth0 SDK performs these requests automatically during login.
                Placeholders shown for runtime-generated values.
              </p>

              <HttpRequestDisplay
                request={{
                  method: "GET",
                  url: buildAuthorizePreview(),
                }}
                title="1. Authorization Request (Browser Redirect)"
              />

              <HttpRequestDisplay
                request={{
                  method: "POST",
                  url: `https://${config.domain}/oauth/token`,
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(
                    {
                      grant_type: "authorization_code",
                      client_id: config.clientId,
                      client_secret: "••••••••",
                      code: "<authorization-code>",
                      code_verifier: "<pkce-verifier>",
                      redirect_uri: `${typeof window !== "undefined" ? window.location.origin : "http://localhost:3000"}/auth/callback`,
                    },
                    null,
                    2
                  ),
                }}
                title="2. Token Exchange (Server-side, after callback)"
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Step 4: Connected Accounts */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant={connectedAccounts !== null ? "secondary" : session ? "default" : "outline"}>4</Badge>
            <CardTitle>Connected Accounts</CardTitle>
          </div>
          <CardDescription>
            View the user&apos;s connected accounts via the My Account API.
            The SDK proxies this request, adding the user&apos;s access token automatically.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            onClick={handleFetchConnectedAccounts}
            disabled={!session || connectedAccountsLoading}
          >
            {connectedAccountsLoading ? "Loading..." : "List Connected Accounts"}
          </Button>
          {connectedAccountsError && (
            <Card className="border-destructive">
              <CardContent className="pt-4">
                <p className="text-sm text-destructive whitespace-pre-wrap">{connectedAccountsError}</p>
              </CardContent>
            </Card>
          )}
          {connectedAccounts !== null && !connectedAccountsError && (
            <div className="space-y-3">
              {connectedAccounts.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No connected accounts found. Use Step 5 to link an external provider.
                </p>
              ) : (
                connectedAccounts.map((raw) => {
                  const account = raw as Record<string, unknown>;
                  return (
                  <Card key={account.id as string} className="border">
                    <CardContent className="pt-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-medium">{account.connection as string}</span>
                          {typeof account.access_type === "string" && (
                            <Badge variant="outline">{account.access_type}</Badge>
                          )}
                        </div>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDisconnect(account.id as string)}
                        >
                          Disconnect
                        </Button>
                      </div>
                      {Array.isArray(account.scopes) && account.scopes.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {(account.scopes as string[]).map((scope) => (
                            <Badge key={scope} variant="secondary" className="text-xs font-mono">
                              {scope}
                            </Badge>
                          ))}
                        </div>
                      )}
                      <div className="flex gap-4 text-xs text-muted-foreground">
                        {typeof account.created_at === "string" && (
                          <span>Created: {new Date(account.created_at).toLocaleString()}</span>
                        )}
                        {typeof account.expires_at === "string" && (
                          <span>Expires: {new Date(account.expires_at).toLocaleString()}</span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground font-mono">{account.id as string}</p>
                    </CardContent>
                  </Card>
                  );
                })
              )}
            </div>
          )}
          {disconnectResult && (
            <div className="space-y-4">
              <HttpRequestDisplay request={disconnectResult.request} title="Disconnect Request" />
              <HttpResponseDisplay response={disconnectResult.response} title="Disconnect Response" />
            </div>
          )}
          {connectedAccountsResult && (
            <details className="text-sm">
              <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                Show raw request/response
              </summary>
              <div className="space-y-4 mt-2">
                <HttpRequestDisplay request={connectedAccountsResult.request} title="Request" />
                <HttpResponseDisplay response={connectedAccountsResult.response} title="Response" />
              </div>
            </details>
          )}
        </CardContent>
      </Card>

      {/* Step 5: Connect Account */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant={connectResult ? "secondary" : session ? "default" : "outline"}>5</Badge>
            <CardTitle>Connect Account</CardTitle>
          </div>
          <CardDescription>
            Link an external provider account using the My Account API Connected Accounts flow.
            This involves two API calls (initiate + complete) with a browser redirect in between.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Connection</Label>
              <ShadSelect
                value={selectedConnection}
                onValueChange={(conn) => {
                  setSelectedConnection(conn);
                  const strategy = connections.find((c) => c.name === conn)?.strategy || conn;
                  const required = (SCOPE_PRESETS[strategy] || []).filter((p) => p.required).map((p) => p.scope);
                  setConnectScopes(required.join(" "));
                }}
                disabled={!session}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a connection..." />
                </SelectTrigger>
                <SelectContent>
                  {connections.length > 0
                    ? connections.map((c) => (
                        <SelectItem key={c.id} value={c.name}>
                          {c.name} ({c.strategy})
                        </SelectItem>
                      ))
                    : Object.keys(SCOPE_PRESETS).map((strategy) => (
                        <SelectItem key={strategy} value={strategy}>
                          {strategy}
                        </SelectItem>
                      ))}
                </SelectContent>
              </ShadSelect>
            </div>

            {/* Scope presets based on selected connection's strategy */}
            {(() => {
              const selectedConn = connections.find((c) => c.name === selectedConnection);
              const strategy = selectedConn?.strategy || selectedConnection;
              const presets = SCOPE_PRESETS[strategy];
              if (!presets) return null;

              const currentScopes = connectScopes.split(" ").filter(Boolean);
              const toggleScope = (scope: string, required?: boolean) => {
                if (required) return;
                if (currentScopes.includes(scope)) {
                  setConnectScopes(currentScopes.filter((s) => s !== scope).join(" "));
                } else {
                  setConnectScopes([...currentScopes, scope].join(" "));
                }
              };

              return (
                <div className="space-y-2">
                  <Label>Common Scopes</Label>
                  <div className="flex flex-wrap gap-2">
                    {presets.map((p) => (
                      <label
                        key={p.scope}
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs select-none transition-colors ${
                          p.required
                            ? "bg-primary text-primary-foreground border-primary opacity-80 cursor-default"
                            : currentScopes.includes(p.scope)
                              ? "bg-primary text-primary-foreground border-primary cursor-pointer"
                              : "bg-background hover:bg-muted border-input cursor-pointer"
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={p.required || currentScopes.includes(p.scope)}
                          onChange={() => toggleScope(p.scope, p.required)}
                          disabled={!session || p.required}
                        />
                        {p.label}
                        {p.required && <span className="text-[10px] opacity-70">(required)</span>}
                      </label>
                    ))}
                  </div>
                </div>
              );
            })()}

            <div className="space-y-2">
              <Label>
                Scopes{" "}
                <span className="text-xs text-muted-foreground">(space-separated, edit freely)</span>
              </Label>
              <Input
                placeholder="https://www.googleapis.com/auth/calendar"
                value={connectScopes}
                onChange={(e) => setConnectScopes(e.target.value)}
                disabled={!session}
              />
            </div>
          </div>
          <Button
            onClick={handleConnectAccount}
            disabled={!session || !selectedConnection || connectLoading}
          >
            {connectLoading ? "Connecting..." : "Connect Account"}
          </Button>
          {connectResult && (
            <div className="space-y-4">
              <HttpRequestDisplay request={connectResult.request} title="Request" />
              <HttpResponseDisplay response={connectResult.response} title="Response" />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Step 6: Token Exchange */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant={exchangeResult ? "secondary" : session ? "default" : "outline"}>6</Badge>
            <CardTitle>Token Exchange</CardTitle>
          </div>
          <CardDescription>
            Exchange your Auth0 refresh token for an external provider&apos;s access token via Token Vault.
            Uses the{" "}
            <code className="text-xs">
              urn:auth0:params:oauth:grant-type:token-exchange:federated-connection-access-token
            </code>{" "}
            grant type.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Connection</Label>
            <ShadSelect
              value={exchangeConnection}
              onValueChange={setExchangeConnection}
              disabled={!session}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a connection..." />
              </SelectTrigger>
              <SelectContent>
                {connections.length > 0
                  ? connections.map((c) => (
                      <SelectItem key={c.id} value={c.name}>
                        {c.name} ({c.strategy})
                      </SelectItem>
                    ))
                  : Object.keys(SCOPE_PRESETS).map((strategy) => (
                      <SelectItem key={strategy} value={strategy}>
                        {strategy}
                      </SelectItem>
                    ))}
              </SelectContent>
            </ShadSelect>
          </div>
          <Button
            onClick={handleTokenExchange}
            disabled={!session || !exchangeConnection || exchangeLoading}
          >
            {exchangeLoading ? "Exchanging..." : "Exchange Token"}
          </Button>
          {exchangeResult && (
            <div className="space-y-4">
              <HttpRequestDisplay request={exchangeResult.request} title="Request" />
              <HttpResponseDisplay response={exchangeResult.response} title="Response" />
            </div>
          )}
          {exchangeTokenData?.access_token && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">External Provider Access Token</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <CodeBlock content={exchangeTokenData.access_token} title="Access Token" />
                {exchangeTokenData.scope && (
                  <p className="text-sm text-muted-foreground">
                    Scope: <code>{exchangeTokenData.scope}</code>
                  </p>
                )}
                {exchangeTokenData.expires_in && (
                  <p className="text-sm text-muted-foreground">
                    Expires in: {exchangeTokenData.expires_in}s
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>

      {/* Step 7: Test External Token */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant={testApiResult ? "secondary" : exchangeTokenData?.access_token ? "default" : "outline"}>7</Badge>
            <CardTitle>Test External Token</CardTitle>
          </div>
          <CardDescription>
            Use the external provider access token from Step 6 to call an API and verify it works.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!exchangeTokenData?.access_token ? (
            <p className="text-sm text-muted-foreground">
              Complete Step 6 first to get an external provider access token.
            </p>
          ) : (
            <>
              {/* API presets based on the exchange connection strategy */}
              {(() => {
                const conn = connections.find((c) => c.name === exchangeConnection);
                const strategy = conn?.strategy || exchangeConnection;
                const presets = TEST_API_PRESETS[strategy];
                if (!presets) return null;

                return (
                  <div className="space-y-2">
                    <Label>Quick Test</Label>
                    <div className="flex flex-wrap gap-2">
                      {presets.map((p) => (
                        <button
                          key={p.url}
                          type="button"
                          className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs cursor-pointer select-none transition-colors ${
                            testApiUrl === p.url
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-background hover:bg-muted border-input"
                          }`}
                          onClick={() => setTestApiUrl(p.url)}
                          title={p.description}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}

              <div className="space-y-2">
                <Label>
                  API URL{" "}
                  <span className="text-xs text-muted-foreground">(GET request with Bearer token)</span>
                </Label>
                <Input
                  placeholder="https://www.googleapis.com/calendar/v3/calendars/primary/events"
                  value={testApiUrl}
                  onChange={(e) => setTestApiUrl(e.target.value)}
                />
              </div>

              <Button
                onClick={handleTestApi}
                disabled={!testApiUrl || testApiLoading}
              >
                {testApiLoading ? "Calling..." : "Call API"}
              </Button>

              {testApiResult && (
                <div className="space-y-4">
                  <HttpRequestDisplay request={testApiResult.request} title="Request" />
                  <HttpResponseDisplay response={testApiResult.response} title="Response" />
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
