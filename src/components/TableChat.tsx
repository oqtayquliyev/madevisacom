'use client';
// The private table channel: the client and everyone who sits or sat at the table, with their photo or portrait,
// role and contribution. Text and image attachments (PNG, JPG, WebP, GIF up to 5 MB; a daily limit per table).
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatLine, Member } from '@/lib/workspace.ts';
import { postChatAction } from '@/app/actions/workspaceTable.ts';
import { Portrait } from './Portrait.tsx';
import s from './TableChat.module.css';

const IMG = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const MAX = 5 * 1024 * 1024;
const when = (iso: string) => iso.slice(0, 16).replace('T', ' ');

export function TableChat({ productId, contributions = {}, compact = false }: { productId: string; contributions?: Record<string, string>; compact?: boolean }) {
  const [lines, setLines] = useState<ChatLine[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const [sending, setSending] = useState(false);
  const [denied, setDenied] = useState(false);
  const since = useRef<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const poll = useCallback(async () => {
    try {
      const r = await fetch(`/api/tables/chat?product=${encodeURIComponent(productId)}${since.current ? `&since=${encodeURIComponent(since.current)}` : ''}`, { cache: 'no-store' });
      const j = (await r.json()) as { ok: boolean; error?: string; messages?: ChatLine[]; members?: Member[] };
      if (!j.ok) {
        if (r.status === 403 || r.status === 401) setDenied(true);
        return;
      }
      if (j.members) setMembers(j.members);
      if (j.messages?.length) {
        setLines((old) => {
          const seen = new Set(old.map((x) => x.id));
          return [...old, ...j.messages!.filter((x) => !seen.has(x.id))];
        });
        since.current = j.messages[j.messages.length - 1].at;
      }
    } catch {
      /* offline: next tick */
    }
  }, [productId]);
  useEffect(() => {
    void poll();
    const t = window.setInterval(poll, 4000);
    return () => window.clearInterval(t);
  }, [poll]);
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [lines.length]);
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const pick = (f: File | null) => {
    setErr('');
    if (!f) return;
    if (!IMG.includes(f.type)) return setErr('Attach a PNG, JPG, WebP or GIF image. Other files go through tasks or deliverables.');
    if (f.size > MAX) return setErr('Images can be 5 MB at most.');
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };
  const clearFile = () => {
    setFile(null);
    setPreview(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const send = async () => {
    if ((!text.trim() && !file) || sending) return;
    setSending(true);
    setErr('');
    try {
      let attachmentId: string | null = null;
      if (file) {
        const fd = new FormData();
        fd.append('file', file);
        const u = await fetch('/api/uploads?purpose=chat', { method: 'POST', body: fd });
        const j = (await u.json().catch(() => ({}))) as { id?: string; error?: string };
        if (!u.ok || !j.id) throw new Error(j.error ?? 'The image could not be uploaded.');
        attachmentId = j.id;
      }
      const r = await postChatAction(productId, text, attachmentId);
      if (!r.ok) throw new Error(r.error);
      setText('');
      clearFile();
      setLines((old) => [...old, r.line]);
      since.current = r.line.at;
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not send.');
    } finally {
      setSending(false);
    }
  };

  if (denied) return null;
  const photo = (id: string | null | undefined) => (id ? `/api/uploads/${id}` : null);

  return (
    <div className={`${s.wrap} ${compact ? s.compact : ''}`}>
      <div className={s.people} aria-label="People in this channel">
        {members.map((m) => (
          <span key={m.id} className={s.person} title={`${m.name} · ${m.role}`}>
            <Portrait name={m.name} size={34} src={photo(m.avatarId)} />
            <span className={s.pt}>
              <b>{m.name.split(' ')[0]}</b>
              <span className={m.side === 'client' ? s.client : s.role}>{m.role}</span>
              <i>{m.side === 'client' ? 'owns the table' : (contributions[m.id] ?? (m.current ? 'seated' : 'former professional'))}</i>
            </span>
          </span>
        ))}
      </div>
      <div className={s.lines} ref={box} aria-live="polite">
        {lines.length === 0 ? <p className={s.hint}>No messages yet. This channel is private to the client and everyone who sits or sat at this table.</p> : null}
        {lines.map((l) =>
          l.kind === 'system' ? (
            <div key={l.id} className={s.sys}>
              {l.body}
            </div>
          ) : (
            <div key={l.id} className={`${s.line} ${l.mine ? s.mine : ''}`}>
              <Portrait name={l.name} size={30} src={photo(l.avatarId)} />
              <div className={s.bubble}>
                <span className={s.who}>
                  <b>{l.name}</b> <span className={l.side === 'client' ? s.client : s.role}>{l.role}</span> <span className={s.meta}>{when(l.at)}</span>
                </span>
                {l.attachmentId ? (
                  <a href={`/api/uploads/${l.attachmentId}`} target="_blank" rel="noopener noreferrer" className={s.img}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/api/uploads/${l.attachmentId}`} alt="Shared image" loading="lazy" />
                  </a>
                ) : null}
                {l.attachmentId && l.body === 'Shared an image' ? null : <span className={s.body}>{l.body}</span>}
              </div>
            </div>
          ),
        )}
      </div>
      {preview ? (
        <div className={s.preview}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Image to send" />
          <button type="button" onClick={clearFile} className={s.x} aria-label="Remove image">
            ×
          </button>
        </div>
      ) : null}
      <div className={s.compose}>
        <button type="button" className={s.attach} onClick={() => fileRef.current?.click()} aria-label="Attach an image" title="Attach an image (5 MB max)">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M21 12.5l-8.5 8.5a6 6 0 0 1-8.5-8.5l9-9a4 4 0 0 1 5.7 5.7l-9 9a2 2 0 0 1-2.8-2.8l8.5-8.5" />
          </svg>
        </button>
        <input ref={fileRef} type="file" accept={IMG.join(',')} hidden onChange={(e) => pick(e.target.files?.[0] ?? null)} />
        <textarea
          rows={2}
          value={text}
          maxLength={1000}
          placeholder="Message the table… Contact details and outside payment links are blocked."
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
          aria-label="Message"
        />
        <button type="button" className={s.send} disabled={sending || (!text.trim() && !file)} onClick={send}>
          {sending ? '…' : 'Send'}
        </button>
      </div>
      {err ? (
        <p className={s.err} role="alert">
          {err}
        </p>
      ) : null}
      <p className={s.rule}>Keep payments on MadeVisa so every role stays protected.</p>
    </div>
  );
}
