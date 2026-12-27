'use client';
// Up to 4 portfolio images: add a tile, remove with ×. Saved immediately.
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { addPortfolioAction, removePortfolioAction } from '@/app/actions/profile.ts';
import { shrinkImage } from './ImagePicker.tsx';
import { IPlus } from './Icons.tsx';

export function PortfolioPicker({ initial, max = 4 }: { initial: string[]; max?: number }) {
  const [ids, setIds] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const add = async (f: File | undefined) => {
    if (!f) return;
    setErr('');
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(f.type) || f.size > 5 * 1024 * 1024) return setErr('PNG, JPG, WebP or GIF up to 5 MB.');
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', await shrinkImage(f), f.name);
      const res = await fetch('/api/uploads?purpose=portfolio', { method: 'POST', body: fd });
      const j = (await res.json().catch(() => ({}))) as { id?: string; error?: string };
      if (!res.ok || !j.id) throw new Error(j.error ?? 'Upload failed.');
      const r = await addPortfolioAction(j.id);
      if (!r.ok) throw new Error(r.error);
      setIds((x) => [...x, j.id!]);
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Upload failed.');
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = '';
    }
  };
  const remove = async (id: string) => {
    setIds((x) => x.filter((y) => y !== id));
    await removePortfolioAction(id);
    router.refresh();
  };
  return (
    <div className="pics">
      <div className="pics-grid">
        {ids.map((id) => (
          <div key={id} className="pics-item">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/uploads/${id}`} alt="Portfolio image" />
            <button type="button" onClick={() => remove(id)} aria-label="Remove image">
              ×
            </button>
          </div>
        ))}
        {ids.length < max ? (
          <button type="button" className="pics-add" onClick={() => ref.current?.click()} disabled={busy}>
            <IPlus size={20} />
            <span>{busy ? 'Uploading…' : 'Add image'}</span>
          </button>
        ) : null}
      </div>
      <input ref={ref} type="file" hidden accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => add(e.target.files?.[0])} />
      <span className="hint">
        {ids.length}/{max} images{err ? ` · ${err}` : ''}
      </span>
    </div>
  );
}
