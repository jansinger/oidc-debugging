"use client";

import { Suspense, useState, useEffect } from "react";
import { useConfig } from "@/hooks/use-config";
import { useSearchParams } from "next/navigation";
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
import { CodeBlock } from "@/components/code-block";
import { HttpRequestDisplay } from "@/components/http-request-display";
import { HttpResponseDisplay } from "@/components/http-response-display";
import { TokenInspector } from "@/components/token-inspector";
import Link from "next/link";

type Step = "configure" | "callback" | "exchanged";

function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export default function AuthCodePage() {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading...</p>}>
      <AuthCodeContent />
    </Suspense>
  );
}

function AuthCodeContent() {
  const { config, isConfigured } = useConfig();
  const searchParams = useSearchParams();
  const [step, setStep] = useState<Step>("configure");
  const [scope, setScope] = useState("openid profile email");
  const [audience, setAudience] = useState("");
  const [connection, setConnection] = useState("");
  const [prompt, setPrompt] = useState("");

  // Callback params
  const [callbackParams, setCallbackParams] = useState<Record<string, unknown> | null>(null);

  // Token exchange
  const [exchangeLoading, setExchangeLoading] = useState(false);
  const [exchangeResult, setExchangeResult] = useState<{
    request: HttpRequestInfo;
    response: HttpResponseInfo;
  } | null>(null);

  // Check if we're returning from callback
  useEffect(() => {
    const stepParam = searchParams.get("step");
    if (stepParam === "callback") {
      setStep("callback");
      // Restore form values saved before redirect
      const saved = sessionStorage.getItem("oidc_auth_code_params");
      if (saved) {
        try {
          const params = JSON.parse(saved);
          if (params.scope) setScope(params.scope);
          if (params.audience) setAudience(params.audience);
          if (params.connection) setConnection(params.connection);
          if (params.prompt) setPrompt(params.prompt);
        } catch {
          // ignore
        }
      }
      // Read callback params from cookie
      const raw = getCookie("oidc_callback_params");
      if (raw) {
        try {
          setCallbackParams(JSON.parse(raw));
        } catch {
          // ignore
        }
      }
    }
  }, [searchParams]);

  useEffect(() => {
    if (config?.audience) setAudience(config.audience);
  }, [config]);

  if (!isConfigured) {
    return (
      <p className="text-muted-foreground">
        Please <Link href="/config" className="underline">configure settings</Link> first.
      </p>
    );
  }

  const buildPreviewUrl = () => {
    if (!config) return "";
    const params = new URLSearchParams({
      response_type: "code",
      client_id: config.clientId,
      redirect_uri: `${window.location.origin}/api/auth-code/callback`,
      scope: scope || "openid profile email",
      state: "<random>",
      code_challenge: "<generated-S256>",
      code_challenge_method: "S256",
    });
    if (audience) params.set("audience", audience);
    if (connection) params.set("connection", connection);
    if (prompt) params.set("prompt", prompt);
    return `https://${config.domain}/authorize?${decodeURIComponent(params.toString())}`;
  };

  const handleStartFlow = async () => {
    // Persist form values so they survive the redirect
    sessionStorage.setItem("oidc_auth_code_params", JSON.stringify({ scope, audience, connection, prompt }));
    const res = await fetch("/api/auth-code/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scope, audience, connection, prompt }),
    });
    const data = await res.json();
    // Redirect to Auth0
    window.location.href = data.authorizeUrl;
  };

  const handleExchange = async () => {
    if (!callbackParams?.code) return;
    setExchangeLoading(true);
    try {
      const res = await fetch("/api/auth-code/exchange", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: callbackParams.code }),
      });
      const data = await res.json();
      setExchangeResult(data);
      setStep("exchanged");
    } finally {
      setExchangeLoading(false);
    }
  };

  const handleReset = () => {
    // Clear cookies
    document.cookie = "oidc_callback_params=; max-age=0; path=/";
    document.cookie = "oidc_code_verifier=; max-age=0; path=/";
    document.cookie = "oidc_state=; max-age=0; path=/";
    sessionStorage.removeItem("oidc_auth_code_params");
    setStep("configure");
    setCallbackParams(null);
    setExchangeResult(null);
    // Remove query params
    window.history.replaceState({}, "", "/flows/auth-code");
  };

  const tokenData = (() => {
    if (!exchangeResult) return null;
    try {
      return JSON.parse(exchangeResult.response.body);
    } catch {
      return null;
    }
  })();

  const error = searchParams.get("error");
  const errorDescription = searchParams.get("error_description");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Authorization Code + PKCE</h1>
          <p className="text-muted-foreground">
            Step-by-step browser redirect flow with PKCE.
          </p>
        </div>
        {step !== "configure" && (
          <Button variant="outline" onClick={handleReset}>
            Reset &amp; Start Over
          </Button>
        )}
      </div>

      {/* Error from Auth0 */}
      {error && (
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="text-destructive">Authorization Error</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-sm">{error}</p>
            {errorDescription && (
              <p className="text-sm text-muted-foreground mt-1">{errorDescription}</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 1: Configure */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant={step === "configure" ? "default" : "secondary"}>1</Badge>
            <CardTitle>Configure Parameters</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Scope</Label>
              <Input
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                disabled={step !== "configure"}
              />
            </div>
            <div className="space-y-2">
              <Label>Audience</Label>
              <Input
                placeholder="https://my-api.example.com"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                disabled={step !== "configure"}
              />
            </div>
            <div className="space-y-2">
              <Label>Connection <span className="text-xs text-muted-foreground">(optional)</span></Label>
              <Input
                placeholder="google-oauth2"
                value={connection}
                onChange={(e) => setConnection(e.target.value)}
                disabled={step !== "configure"}
              />
            </div>
            <div className="space-y-2">
              <Label>Prompt <span className="text-xs text-muted-foreground">(optional)</span></Label>
              <Input
                placeholder="login, consent, none"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                disabled={step !== "configure"}
              />
            </div>
          </div>

          {step === "configure" && config && (
            <>
              <CardDescription className="font-medium">Authorize URL Preview</CardDescription>
              <CodeBlock
                content={buildPreviewUrl()}
                title="GET (PKCE code_challenge and state will be generated at runtime)"
              />
              <Button onClick={handleStartFlow}>
                Start Authorization (Redirect to Auth0)
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      {/* Step 2: Callback Parameters */}
      {(step === "callback" || step === "exchanged") && callbackParams && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Badge variant={step === "callback" ? "default" : "secondary"}>2</Badge>
              <CardTitle>Callback Parameters</CardTitle>
            </div>
            <CardDescription>
              Auth0 redirected back to your callback URL with these parameters
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <CodeBlock
              content={JSON.stringify(callbackParams.all || callbackParams, null, 2)}
              title="Query Parameters"
            />
            {Boolean(callbackParams.code) && step === "callback" && (
              <Button onClick={handleExchange} disabled={exchangeLoading}>
                {exchangeLoading ? "Exchanging..." : "Exchange Code for Tokens"}
              </Button>
            )}
            {step === "exchanged" && (
              <Badge variant="secondary">Code exchanged</Badge>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 3: Token Exchange */}
      {exchangeResult && (
        <>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Badge>3</Badge>
                <CardTitle>Token Exchange</CardTitle>
              </div>
              <CardDescription>
                POST to the token endpoint with the authorization code and PKCE verifier
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <HttpRequestDisplay request={exchangeResult.request} title="Request" />
              <HttpResponseDisplay response={exchangeResult.response} title="Response" />
            </CardContent>
          </Card>

          {tokenData?.id_token && (
            <Card>
              <CardHeader>
                <CardTitle>ID Token</CardTitle>
              </CardHeader>
              <CardContent>
                <TokenInspector token={tokenData.id_token} label="ID Token" />
              </CardContent>
            </Card>
          )}

          {tokenData?.access_token && (
            <Card>
              <CardHeader>
                <CardTitle>Access Token</CardTitle>
              </CardHeader>
              <CardContent>
                <TokenInspector token={tokenData.access_token} label="Access Token" />
              </CardContent>
            </Card>
          )}

          {tokenData?.refresh_token && (
            <Card>
              <CardHeader>
                <CardTitle>Refresh Token</CardTitle>
              </CardHeader>
              <CardContent>
                <CodeBlock content={tokenData.refresh_token} title="Refresh Token" />
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
