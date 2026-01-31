"use client";

import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { TokenInspector } from "@/components/token-inspector";

export default function TokensPage() {
  const [token, setToken] = useState("");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Token Inspector</h1>
        <p className="text-muted-foreground">
          Paste any JWT to decode and inspect its contents.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Input</CardTitle>
          <CardDescription>Paste a JWT (ID token, access token, etc.)</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Label htmlFor="token">JWT Token</Label>
            <Textarea
              id="token"
              placeholder="eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9..."
              value={token}
              onChange={(e) => setToken(e.target.value.trim())}
              rows={4}
              className="font-mono text-xs"
            />
          </div>
        </CardContent>
      </Card>

      {token && (
        <Card>
          <CardHeader>
            <CardTitle>Decoded</CardTitle>
          </CardHeader>
          <CardContent>
            <TokenInspector token={token} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
