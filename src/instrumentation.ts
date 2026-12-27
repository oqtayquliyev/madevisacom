// Next.js calls onRequestError for every uncaught server error. We keep a trimmed record for the admin error page.
export async function onRequestError(err: unknown, request: { path: string }, _context: unknown): Promise<void> {
  // The import sits inside the runtime check so the edge bundle never pulls in Node-only modules (node:crypto).
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { logError } = await import('@/lib/errors.ts');
    const digest = typeof err === 'object' && err && 'digest' in err ? String((err as { digest: unknown }).digest) : '';
    await logError(err, request?.path ?? '', digest);
  }
}
