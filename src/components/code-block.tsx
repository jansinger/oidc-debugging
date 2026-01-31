"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

interface CodeBlockProps {
  content: string;
  language?: string;
  title?: string;
}

export function CodeBlock({ content, title }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative rounded-md border bg-muted/50">
      {title && (
        <div className="flex items-center justify-between border-b px-3 py-1.5 text-xs text-muted-foreground">
          <span>{title}</span>
          <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={copy} aria-label="Copy code to clipboard">
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      )}
      {!title && (
        <Button
          variant="ghost"
          size="sm"
          className="absolute right-1 top-1 h-6 text-xs"
          onClick={copy}
          aria-label="Copy code to clipboard"
        >
          {copied ? "Copied" : "Copy"}
        </Button>
      )}
      <pre className="overflow-x-auto p-3 text-sm">
        <code>{content}</code>
      </pre>
    </div>
  );
}
