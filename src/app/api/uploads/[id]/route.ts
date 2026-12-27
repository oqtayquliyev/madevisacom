// Serves an uploaded image after a permission check. Table screenshots follow the table's audience; evidence and
// message attachments are visible to the two people at the seat (and admins); anything unattached only to its uploader.
import { currentUser, isAdmin } from '@/lib/session.ts';
import { readUpload, mayOpenUpload } from '@/lib/uploads.ts';

export const runtime = 'nodejs';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const up = await readUpload(id);
  if (!up) return new Response('Not found', { status: 404 });
  const user = await currentUser();
  const access = await mayOpenUpload(id, user, user ? await isAdmin(user) : false);
  if (!access.allowed) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(up.bytes), {
    headers: {
      'Content-Type': up.mime,
      // PDFs are never rendered inside MadeVisa: they download.
      'Content-Disposition': (up.mime as string) === 'application/pdf' ? `attachment; filename="attachment-${id.slice(0, 8)}.pdf"` : 'inline',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': access.isPublic ? 'public, max-age=3600' : 'private, no-store',
    },
  });
}
