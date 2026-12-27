'use client';
import { useRef, useState } from 'react';

const MAX_BYTES = 5 * 1024 * 1024;

/** Shrinks big screenshots in the browser so they stay well under the 5 MB limit and the host's request cap. */
export async function shrinkImage(file: File): Promise<Blob> {
  if (file.size <= 1_500_000 || !/^image\/(png|jpe?g|webp)$/.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
    const out = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/jpeg', 0.85));
    return out && out.size < file.size ? out : file;
  } catch {
    return file;
  }
}

/**
 * A screenshot field: uploads as soon as a file is chosen and puts the upload id in a hidden input named `name`.
 * `purpose` decides who may open the image later (evidence: the two people at the seat; message: the thread).
 */
export function ImagePicker({ name, purpose, label, initialId = null }: { name: string; purpose: 'evidence' | 'message'; label: string; initialId?: string | null }) {
  const [id, setId] = useState<string | null>(initialId);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const ref = useRef<HTMLInputElement>(null);
  const pick = async (f: File | undefined) => {
    if (!f) return;
    setProblem(null);
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(f.type)) return setProblem('Choose a PNG, JPG, WebP or GIF image.');
    if (f.size > MAX_BYTES) return setProblem('That file is over 5 MB.');
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', await shrinkImage(f), f.name);
      const res = await fetch(`/api/uploads?purpose=${purpose}`, { method: 'POST', body: fd });
      const j = (await res.json().catch(() => ({}))) as { id?: string; error?: string };
      if (!res.ok || !j.id) setProblem(j.error ?? 'Upload failed. Try again.');
      else setId(j.id);
    } catch {
      setProblem('Upload failed. Check your connection and try again.');
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = '';
    }
  };
  return (
    <div className="field">
      <span className="label">{label}</span>
      <input type="hidden" name={name} value={id ?? ''} />
      {id ? (
        <div className="up-prev">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/uploads/${id}`} alt="Attached screenshot" />
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setId(null)}>
            Remove
          </button>
        </div>
      ) : (
        <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => pick(e.target.files?.[0])} disabled={busy} aria-label={label} />
      )}
      {busy ? <p className="small muted">Uploading…</p> : null}
      {problem ? <p className="small" style={{ color: 'var(--bad, #b42318)' }} role="alert">{problem}</p> : null}
    </div>
  );
}
