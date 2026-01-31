"use client";

import Link from "next/link";
import { useConfig } from "@/hooks/use-config";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const flows = [
  {
    href: "/flows/auth-code",
    title: "Authorization Code + PKCE",
    description:
      "Standard browser-based flow. Redirects to Auth0, exchanges code for tokens.",
    appTypes: ["regular_web", "spa"] as string[],
    badge: "Interactive",
  },
  {
    href: "/flows/client-credentials",
    title: "Client Credentials",
    description:
      "Machine-to-machine flow. No user interaction, exchanges client credentials for an access token.",
    appTypes: ["machine_to_machine", "regular_web"] as string[],
    badge: "M2M",
  },
  {
    href: "/flows/device-flow",
    title: "Device Authorization",
    description:
      "For devices without browsers. Shows a user code and polls for authorization.",
    appTypes: ["regular_web", "spa"] as string[],
    badge: "Device",
  },
  {
    href: "/flows/token-vault",
    title: "Token Vault",
    description:
      "Exchange Auth0 refresh tokens for external provider access tokens via federated connections.",
    appTypes: ["regular_web", "spa"] as string[],
    badge: "Token Vault",
  },
];

export default function FlowsPage() {
  const { config, isConfigured } = useConfig();

  if (!isConfigured) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Select a Flow</h1>
        <p className="text-muted-foreground">
          Please <Link href="/config" className="underline">configure your Auth0 settings</Link> first.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Select a Flow</h1>
        <p className="text-muted-foreground">
          Choose an OAuth2/OIDC flow to test and debug.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {flows.map((flow) => {
          const disabled = !flow.appTypes.includes(config!.appType);
          return (
            <Link
              key={flow.href}
              href={disabled ? "#" : flow.href}
              className={cn(disabled && "pointer-events-none opacity-50")}
            >
              <Card className="h-full transition-colors hover:border-foreground/20">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{flow.title}</CardTitle>
                    <Badge variant="secondary">{flow.badge}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription>{flow.description}</CardDescription>
                  {disabled && (
                    <p className="mt-2 text-xs text-destructive">
                      Not available for {config!.appType} apps
                    </p>
                  )}
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
