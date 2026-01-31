"use client";

import { useState, useEffect } from "react";
import { useConfig } from "@/hooks/use-config";
import { OIDCConfig } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CodeBlock } from "@/components/code-block";

const APP_BASE_URL =
  typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";

export default function ConfigPage() {
  const { config, save, loading } = useConfig();
  const [form, setForm] = useState<OIDCConfig>({
    domain: "",
    clientId: "",
    clientSecret: "",
    audience: "",
    appType: "regular_web",
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (config) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing form from async localStorage hydration
      setForm(config);
    }
  }, [config]);

  const handleSave = async () => {
    await save(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  if (loading) return <p className="text-muted-foreground">Loading...</p>;

  const authCodeCallbackUrl = `${APP_BASE_URL}/api/auth-code/callback`;
  const sdkCallbackUrl = `${APP_BASE_URL}/auth/callback`;
  const tokenVaultReturnUrl = `${APP_BASE_URL}/flows/token-vault`;
  const allCallbackUrls = `${authCodeCallbackUrl}, ${sdkCallbackUrl}, ${tokenVaultReturnUrl}`;
  const logoutUrl = APP_BASE_URL;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Auth0 Configuration</h1>
        <p className="text-muted-foreground">
          Enter your Auth0 application settings. These are stored locally.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Application Settings</CardTitle>
          <CardDescription>
            Find these in your Auth0 Dashboard under Applications &gt; Settings
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="domain">Domain</Label>
              <Input
                id="domain"
                placeholder="dev-xxxxx.us.auth0.com"
                value={form.domain}
                onChange={(e) => setForm({ ...form, domain: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="appType">Application Type</Label>
              <Select
                value={form.appType}
                onValueChange={(v) =>
                  setForm({ ...form, appType: v as OIDCConfig["appType"] })
                }
              >
                <SelectTrigger id="appType">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="regular_web">Regular Web Application</SelectItem>
                  <SelectItem value="spa">Single Page Application</SelectItem>
                  <SelectItem value="machine_to_machine">Machine to Machine</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="clientId">Client ID</Label>
            <Input
              id="clientId"
              placeholder="your-client-id"
              value={form.clientId}
              onChange={(e) => setForm({ ...form, clientId: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="clientSecret">
              Client Secret
              {form.appType === "spa" && (
                <span className="ml-2 text-xs text-muted-foreground">
                  (not needed for SPA)
                </span>
              )}
            </Label>
            <Input
              id="clientSecret"
              type="password"
              placeholder="your-client-secret"
              value={form.clientSecret}
              onChange={(e) => setForm({ ...form, clientSecret: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="audience">
              API Audience
              <span className="ml-2 text-xs text-muted-foreground">
                (optional for auth code, required for client credentials)
              </span>
            </Label>
            <Input
              id="audience"
              placeholder="https://my-api.example.com"
              value={form.audience}
              onChange={(e) => setForm({ ...form, audience: e.target.value })}
            />
          </div>

          <Button onClick={handleSave} disabled={!form.domain || !form.clientId}>
            {saved ? "Saved!" : "Save Configuration"}
          </Button>
        </CardContent>
      </Card>

      {form.domain && form.clientId && (
        <Card>
          <CardHeader>
            <CardTitle>URLs to Configure in Auth0</CardTitle>
            <CardDescription>
              Add these URLs to your Auth0 application settings
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {form.appType !== "machine_to_machine" && (
              <>
                <div>
                  <Label className="text-xs text-muted-foreground">
                    Allowed Callback URLs
                  </Label>
                  <CodeBlock content={allCallbackUrls} title="Callback URLs" />
                  <p className="mt-1 text-xs text-muted-foreground">
                    Auth Code flow ({authCodeCallbackUrl}), Token Vault SDK login ({sdkCallbackUrl}), and Connected Accounts return ({tokenVaultReturnUrl})
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">
                    Allowed Logout URLs
                  </Label>
                  <CodeBlock content={logoutUrl} title="Logout URL" />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">
                    Allowed Web Origins
                  </Label>
                  <CodeBlock content={APP_BASE_URL} title="Web Origin" />
                </div>
              </>
            )}
            <div>
              <Label className="text-xs text-muted-foreground">Issuer URL</Label>
              <CodeBlock content={`https://${form.domain}/`} title="Issuer" />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
