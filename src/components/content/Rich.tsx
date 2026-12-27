// Inline markup for content text: **bold** and [label](href). Internal links use next/link so they are crawlable
// and prefetched; external links open in a new tab with rel=noopener.
import Link from 'next/link';
import type { ReactNode } from 'react';

export function Rich({ text }: { text: string }) {
  const out: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) out.push(<strong key={k++}>{m[1]}</strong>);
    else if (m[3].startsWith('/'))
      out.push(
        <Link key={k++} href={m[3]} className="link">
          {m[2]}
        </Link>,
      );
    else
      out.push(
        <a key={k++} href={m[3]} className="link" target="_blank" rel="noopener noreferrer">
          {m[2]}
        </a>,
      );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}

/** Plain text (for meta tags and JSON-LD). */
export const plain = (s: string) => s.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
