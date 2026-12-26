"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";

/** Shows a username or a command and copies it. If the browser refuses, the text can still be read and selected. */
export function CopyButton({ label, value }: { label?: string; value: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button className="btn copy" type="button" onClick={copy} title={`Copy ${value}`}>
      {label ? <span>{label}: {value}</span> : <code>{value}</code>}
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      <span className="copy-note" role="status">
        {copied && "Copied"}
      </span>
    </button>
  );
}
