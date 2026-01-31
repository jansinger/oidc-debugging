"use client";

import { useState } from "react";
import { useConfig } from "@/hooks/use-config";
import { HttpRequestInfo, HttpResponseInfo } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { HttpRequestDisplay } from "@/components/http-request-display";
import { HttpResponseDisplay } from "@/components/http-response-display";
import { TokenInspector } from "@/components/token-inspector";
import { Separator } from "@/components/ui/separator";
import Link from "next/link";

export default function ClientCredentialsPage() {
  const { config, isConfigured } = useConfig();
  const [audience, setAudience] = useState("");
  const [scope, setScope] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    request: HttpRequestInfo;
    response: HttpResponseInfo;
  } | null>(null);

  if (!isConfigured) {
    return (
      <div>
        <p className="text-muted-foreground">
          Please <Link href="/config" className="underline">configure settings</Link> first.
        </p>
      </div>
    );
  }

  const handleExecute = async () => {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/client-credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audience: audience || config!.audience,
          scope,
        }),
      });
      const data = await res.json();
      setResult(data);
    } finally {
      setLoading(false);
    }
  };

  const accessToken = (() => {
    if (!result) return null;
    try {
      const body = JSON.parse(result.response.body);
      return body.access_token || null;
    } catch {
      return null;
    }
  })();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Client Credentials Flow</h1>
        <p className="text-muted-foreground">
          Machine-to-machine token exchange. No user interaction.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Parameters</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="audience">Audience</Label>
            <Input
              id="audience"
              placeholder={config!.audience || "https://my-api.example.com"}
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="scope">Scope (optional)</Label>
            <Input
              id="scope"
              placeholder="read:users write:users"
              value={scope}
              onChange={(e) => setScope(e.target.value)}
            />
          </div>
          <Button onClick={handleExecute} disabled={loading}>
            {loading ? "Requesting..." : "Execute Token Request"}
          </Button>
        </CardContent>
      </Card>

      {result && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Request</CardTitle>
            </CardHeader>
            <CardContent>
              <HttpRequestDisplay request={result.request} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Response</CardTitle>
            </CardHeader>
            <CardContent>
              <HttpResponseDisplay response={result.response} />
            </CardContent>
          </Card>

          {accessToken && (
            <Card>
              <CardHeader>
                <CardTitle>Access Token</CardTitle>
              </CardHeader>
              <CardContent>
                <TokenInspector token={accessToken} label="Access Token" />
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
