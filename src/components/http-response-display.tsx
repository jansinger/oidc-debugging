"use client";

import { HttpResponseInfo } from "@/lib/types";
import { CodeBlock } from "./code-block";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface Props {
  response: HttpResponseInfo;
  title?: string;
}

export function HttpResponseDisplay({ response, title }: Props) {
  const isOk = response.status >= 200 && response.status < 300;

  let formatted = response.body;
  try {
    formatted = JSON.stringify(JSON.parse(response.body), null, 2);
  } catch {
    // keep as-is
  }

  return (
    <div className="space-y-2">
      {title && <p className="text-sm font-medium">{title}</p>}
      <div className="flex items-center gap-2">
        <Badge
          variant="outline"
          className={cn(isOk ? "border-green-500 text-green-600" : "border-red-500 text-red-600")}
        >
          {response.status}
        </Badge>
      </div>
      <CodeBlock content={formatted} title="Response Body" />
    </div>
  );
}
