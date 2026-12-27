'use client';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="wrap section" style={{ textAlign: 'center', maxWidth: 520 }}>
      <h1 className="h2">Something went wrong</h1>
      <p className="muted" style={{ marginTop: 8 }}>
        The page failed to load. Nothing you entered was lost on our side. Try again.
      </p>
      <p className="tiny muted" style={{ marginTop: 8 }}>
        Running this site? Open <a className="link" href="/api/health">/api/health</a> to check the database setup.
      </p>
      <p style={{ marginTop: 20 }}>
        <button className="btn btn-ember" onClick={reset}>
          Try again
        </button>
      </p>
    </div>
  );
}
