"use client";

import { HttpRequestInfo } from "@/lib/types";
import { CodeBlock } from "./code-block";
import { Badge } from "@/components/ui/badge";

interface Props {
  request: HttpRequestInfo;
  title?: string;
}

export function HttpRequestDisplay({ request, title }: Props) {
  const curlParts = [`curl -X ${request.method} '${request.url}'`];
  if (request.headers) {
    for (const [k, v] of Object.entries(request.headers)) {
      curlParts.push(`  -H '${k}: ${v}'`);
    }
  }
  if (request.body) {
    curlParts.push(`  -d '${request.body}'`);
  }
  const curl = curlParts.join(" \\\n");

  return (
    <div className="space-y-2">
      {title && <p className="text-sm font-medium">{title}</p>}
      <div className="flex items-center gap-2">
        <Badge variant="outline">{request.method}</Badge>
        <code className="text-xs break-all">{request.url}</code>
      </div>
      {request.headers && Object.keys(request.headers).length > 0 && (
        <CodeBlock
          content={JSON.stringify(request.headers, null, 2)}
          title="Headers"
        />
      )}
      {request.body && (
        <CodeBlock content={formatBody(request.body)} title="Body" />
      )}
      <CodeBlock content={curl} title="cURL" />
    </div>
  );
}

function formatBody(body: string): string {
  try {
    return JSON.stringify(JSON.parse(body), null, 2);
  } catch {
    return body;
  }
}
