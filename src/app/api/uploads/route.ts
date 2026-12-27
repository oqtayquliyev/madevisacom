// POST a screenshot (multipart, field "file"). Signed-in people only, 5 MB at most, images only.
import { currentUser } from '@/lib/session.ts';
import { saveUpload, MAX_UPLOAD_BYTES, type UploadPurpose } from '@/lib/uploads.ts';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: 'Sign in to upload a screenshot.' }, { status: 401 });
  const declared = Number(req.headers.get('content-length') ?? 0);
  if (declared > MAX_UPLOAD_BYTES + 200_000) return Response.json({ error: 'Screenshots can be 5 MB at most.' }, { status: 413 });
  let file: FormDataEntryValue | null = null;
  try {
    file = (await req.formData()).get('file');
  } catch {
    return Response.json({ error: 'Could not read that upload.' }, { status: 400 });
  }
  if (!file || typeof file === 'string') return Response.json({ error: 'Choose an image to upload.' }, { status: 400 });
  const asked = new URL(req.url).searchParams.get('purpose');
  const purpose: UploadPurpose = asked === 'evidence' || asked === 'message' || asked === 'logo' || asked === 'proposal' || asked === 'chat' || asked === 'avatar' || asked === 'portfolio' ? asked : 'table';
  const r = await saveUpload(user.id, new Uint8Array(await file.arrayBuffer()), new Date(), purpose);
  if (!r.ok) return Response.json({ error: r.error }, { status: r.status });
  return Response.json({ id: r.id, url: `/api/uploads/${r.id}` });
}
