"use client";

import { useState, useRef, useCallback } from "react";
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
import { HttpRequestDisplay } from "@/components/http-request-display";
import { HttpResponseDisplay } from "@/components/http-response-display";
import { TokenInspector } from "@/components/token-inspector";
import Link from "next/link";

type Step = "configure" | "device-code" | "polling" | "complete" | "error";

interface DeviceCodeResponse {
  device_code: string;
  user_code: string;
  verification_uri: string;
  verification_uri_complete?: string;
  expires_in: number;
  interval: number;
}

interface PollAttempt {
  attempt: number;
  request: HttpRequestInfo;
  response: HttpResponseInfo;
}

export default function DeviceFlowPage() {
  const { config, isConfigured } = useConfig();
  const [step, setStep] = useState<Step>("configure");
  const [audience, setAudience] = useState("");
  const [scope, setScope] = useState("openid profile email");
  const [deviceCodeReq, setDeviceCodeReq] = useState<HttpRequestInfo | null>(null);
  const [deviceCodeRes, setDeviceCodeRes] = useState<HttpResponseInfo | null>(null);
  const [deviceCode, setDeviceCode] = useState<DeviceCodeResponse | null>(null);
  const [pollAttempts, setPollAttempts] = useState<PollAttempt[]>([]);
  const [tokenResult, setTokenResult] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const handleStart = async () => {
    try {
      const res = await fetch("/api/device-flow/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audience: audience || config!.audience, scope }),
      });
      const data = await res.json();
      setDeviceCodeReq(data.request);
      setDeviceCodeRes(data.response);

      if (data.response.status >= 200 && data.response.status < 300) {
        const parsed = JSON.parse(data.response.body) as DeviceCodeResponse;
        setDeviceCode(parsed);
        setStep("device-code");
      } else {
        setErrorMsg(data.response.body);
        setStep("error");
      }
    } catch (err) {
      setErrorMsg(String(err));
      setStep("error");
    }
  };

  const startPolling = useCallback(() => {
    if (!deviceCode) return;
    setStep("polling");
    let attempt = 0;

    pollingRef.current = setInterval(async () => {
      attempt++;
      try {
        const res = await fetch("/api/device-flow/poll", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ device_code: deviceCode.device_code }),
        });
        const data = await res.json();

        const pollAttempt: PollAttempt = {
          attempt,
          request: data.request,
          response: data.response,
        };
        setPollAttempts((prev) => [...prev, pollAttempt]);

        // Check if we got tokens
        try {
          const body = JSON.parse(data.response.body);
          if (body.access_token) {
            // Success!
            if (pollingRef.current) clearInterval(pollingRef.current);
            setTokenResult(data.response.body);
            setStep("complete");
          } else if (body.error === "expired_token" || body.error === "access_denied") {
            if (pollingRef.current) clearInterval(pollingRef.current);
            setErrorMsg(body.error_description || body.error);
            setStep("error");
          }
          // authorization_pending or slow_down: continue polling
        } catch {
          // parse error, continue
        }
      } catch (err) {
        if (pollingRef.current) clearInterval(pollingRef.current);
        setErrorMsg(String(err));
        setStep("error");
      }
    }, (deviceCode.interval || 5) * 1000);
  }, [deviceCode]);

  const handleReset = () => {
    if (pollingRef.current) clearInterval(pollingRef.current);
    setStep("configure");
    setDeviceCode(null);
    setDeviceCodeReq(null);
    setDeviceCodeRes(null);
    setPollAttempts([]);
    setTokenResult(null);
    setErrorMsg("");
  };

  if (!isConfigured) {
    return (
      <p className="text-muted-foreground">
        Please <Link href="/config" className="underline">configure settings</Link> first.
      </p>
    );
  }

  const tokenData = (() => {
    if (!tokenResult) return null;
    try {
      return JSON.parse(tokenResult);
    } catch {
      return null;
    }
  })();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Device Authorization Flow</h1>
          <p className="text-muted-foreground">
            For devices without browsers. Displays a user code for authorization.
          </p>
        </div>
        {step !== "configure" && (
          <Button variant="outline" onClick={handleReset}>
            Reset
          </Button>
        )}
      </div>

      {/* Step 1: Configure */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant={step === "configure" ? "default" : "secondary"}>1</Badge>
            <CardTitle>Parameters</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Audience</Label>
              <Input
                placeholder={config!.audience || "https://my-api.example.com"}
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                disabled={step !== "configure"}
              />
            </div>
            <div className="space-y-2">
              <Label>Scope</Label>
              <Input
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                disabled={step !== "configure"}
              />
            </div>
          </div>
          {step === "configure" && (
            <Button onClick={handleStart}>Request Device Code</Button>
          )}
        </CardContent>
      </Card>

      {/* Step 2: Device Code */}
      {(deviceCodeReq || deviceCode) && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Badge variant={step === "device-code" ? "default" : "secondary"}>2</Badge>
              <CardTitle>Device Code Request</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {deviceCodeReq && <HttpRequestDisplay request={deviceCodeReq} title="Request" />}
            {deviceCodeRes && <HttpResponseDisplay response={deviceCodeRes} title="Response" />}

            {deviceCode && (
              <>
                <div className="rounded-lg border-2 border-dashed p-6 text-center space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Open the verification URL and enter the code:
                  </p>
                  <p className="text-4xl font-mono font-bold tracking-widest">
                    {deviceCode.user_code}
                  </p>
                  <a
                    href={deviceCode.verification_uri_complete || deviceCode.verification_uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm underline text-blue-600"
                  >
                    {deviceCode.verification_uri}
                  </a>
                  <p className="text-xs text-muted-foreground">
                    Expires in {deviceCode.expires_in}s
                  </p>
                </div>

                {step === "device-code" && (
                  <Button onClick={startPolling}>Start Polling for Token</Button>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 3: Polling */}
      {pollAttempts.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Badge variant={step === "polling" ? "default" : "secondary"}>3</Badge>
              <CardTitle>
                Polling {step === "polling" && <span className="text-sm font-normal text-muted-foreground">(waiting...)</span>}
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {pollAttempts.map((p) => (
              <div key={p.attempt} className="rounded border p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">Attempt {p.attempt}</Badge>
                  <Badge
                    variant="outline"
                    className={
                      p.response.status >= 200 && p.response.status < 300
                        ? "border-green-500 text-green-600"
                        : "border-yellow-500 text-yellow-600"
                    }
                  >
                    {p.response.status}
                  </Badge>
                </div>
                <HttpResponseDisplay response={p.response} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Step 4: Result */}
      {step === "complete" && tokenData && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Badge>4</Badge>
              <CardTitle>Token Result</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {tokenData.access_token && (
              <TokenInspector token={tokenData.access_token} label="Access Token" />
            )}
            {tokenData.id_token && (
              <TokenInspector token={tokenData.id_token} label="ID Token" />
            )}
          </CardContent>
        </Card>
      )}

      {/* Error */}
      {step === "error" && (
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="text-destructive">Error</CardTitle>
          </CardHeader>
          <CardContent>
            <p>{errorMsg}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
