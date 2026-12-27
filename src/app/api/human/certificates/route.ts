// GET /api/human/certificates — verify by ?code=WIM-... or list caller's earned certificates
// POST /api/human/certificates — issue a verifiable MadeVisa Certificate of Assessment Completion
import { currentUser } from '@/lib/session.ts';
import { hitRateLimit } from '@/lib/ratelimit.ts';
import {
  getCertificateByCode,
  issueCertificate,
  listCertificates,
} from '@/lib/human/development.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const u = new URL(req.url);
  const code = (u.searchParams.get('code') ?? '').trim();
  const sessionKey = (u.searchParams.get('session') ?? '').trim().slice(0, 64);

  try {
    if (code) {
      const cert = await getCertificateByCode(code);
      if (!cert) {
        return Response.json({ verified: false, error: 'Certificate code not found.' }, { status: 404 });
      }
      return Response.json({ verified: true, certificate: cert });
    }

    const user = await currentUser();
    const certificates = await listCertificates({
      userId: user?.id ?? null,
      sessionKey,
      limit: 30,
    });
    return Response.json({ certificates });
  } catch (err) {
    console.error('[api/human/certificates] GET error:', err instanceof Error ? err.message : err);
    return Response.json({ error: 'Could not verify certificate.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const attemptId = typeof body.attemptId === 'string' ? body.attemptId.trim().slice(0, 64) : '';
  const holderName = typeof body.holderName === 'string' ? body.holderName.trim().slice(0, 80) : '';
  const sessionKey = typeof body.sessionKey === 'string' ? body.sessionKey.trim().slice(0, 64) : 'anon';

  if (!attemptId || !holderName) {
    return Response.json({ error: 'attemptId and holderName are required.' }, { status: 400 });
  }

  try {
    const user = await currentUser();
    const rlKey = user ? `cert_issue:${user.id}` : `cert_issue:${sessionKey || 'anon'}`;
    if (!(await hitRateLimit(rlKey, 30, 3600)).allowed) {
      return Response.json({ error: 'Too many certificate requests right now.' }, { status: 429 });
    }

    const res = await issueCertificate({
      userId: user?.id ?? null,
      sessionKey,
      holderName,
      attemptId,
    });

    if ('error' in res) {
      return Response.json({ error: res.error }, { status: res.status });
    }

    return Response.json({ ok: true, certificate: res.certificate });
  } catch (err) {
    console.error('[api/human/certificates] POST error:', err instanceof Error ? err.message : err);
    return Response.json({ error: 'Could not issue certificate.' }, { status: 500 });
  }
}
