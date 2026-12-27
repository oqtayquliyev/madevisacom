'use client';
// A read-only link with a Copy button. Clicking the field selects and copies it too.
import { useState } from 'react';

export function CopyField({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async (el?: HTMLInputElement | null) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      el?.select();
      document.execCommand?.('copy');
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <span className="cpf">
      <input className="input small" readOnly value={value} aria-label={label} onFocus={(e) => e.currentTarget.select()} onClick={(e) => copy(e.currentTarget)} />
      <button type="button" className={`btn btn-sm${copied ? ' cpf-ok' : ''}`} onClick={() => copy()}>
        {copied ? 'Copied' : 'Copy'}
      </button>
    </span>
  );
}
