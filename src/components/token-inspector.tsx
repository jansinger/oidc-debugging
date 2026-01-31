"use client";

import { useState } from "react";
import { CodeBlock } from "./code-block";
import { Badge } from "@/components/ui/badge";

interface DecodedJWT {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signature: string;
}

interface Props {
  token: string;
  label?: string;
}

function decodeJWTClient(token: string): DecodedJWT | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const header = JSON.parse(atob(parts[0].replace(/-/g, "+").replace(/_/g, "/")));
    const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
    return { header, payload, signature: parts[2] };
  } catch {
    return null;
  }
}

function formatTimestamp(value: unknown): string {
  if (typeof value !== "number") return String(value);
  const date = new Date(value * 1000);
  return `${value} (${date.toISOString()})`;
}

function formatPayload(payload: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (["iat", "exp", "nbf", "auth_time"].includes(key)) {
      result[key] = formatTimestamp(value);
    } else {
      result[key] = value;
    }
  }
  return result;
}

function isTokenExpired(payload: Record<string, unknown>): boolean {
  if (typeof payload.exp !== "number") return false;
  return payload.exp * 1000 < Date.now();
}

export function TokenInspector({ token, label }: Props) {
  const [expired] = useState(() => {
    const decoded = decodeJWTClient(token);
    return decoded ? isTokenExpired(decoded.payload) : false;
  });

  if (!token) {
    return <p className="text-sm text-muted-foreground">No token available</p>;
  }

  const decoded = decodeJWTClient(token);

  if (!decoded) {
    return (
      <div className="space-y-2">
        {label && <p className="text-sm font-medium">{label}</p>}
        <Badge variant="secondary">Opaque token (not a JWT)</Badge>
        <CodeBlock content={token} title="Raw Token" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {label && (
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium">{label}</p>
          {expired && <Badge variant="destructive">Expired</Badge>}
          {!expired && typeof decoded.payload.exp === "number" && (
            <Badge variant="secondary">Valid</Badge>
          )}
        </div>
      )}
      <CodeBlock
        content={JSON.stringify(decoded.header, null, 2)}
        title="Header"
      />
      <CodeBlock
        content={JSON.stringify(formatPayload(decoded.payload), null, 2)}
        title="Payload"
      />
      <CodeBlock content={decoded.signature} title="Signature" />
      <CodeBlock content={token} title="Raw Token" />
    </div>
  );
}
