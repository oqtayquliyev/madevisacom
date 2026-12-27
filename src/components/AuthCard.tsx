import { MothMark } from './Brand.tsx';
import { IconGoogle } from './ui.tsx';

export function AuthCard({ title, sub, children }: { title: string; sub?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="wrap section auth">
      <div style={{ display: 'grid', placeItems: 'center', marginBottom: 18 }}>
        <MothMark size={44} />
      </div>
      <h1 className="h2" style={{ textAlign: 'center' }}>
        {title}
      </h1>
      {sub ? (
        <p className="muted" style={{ textAlign: 'center', marginTop: 8 }}>
          {sub}
        </p>
      ) : null}
      <div className="card auth-card">
        {children}
      </div>
    </div>
  );
}

/** Always shown. If Google is not configured yet, the route sends people back with a clear message. */
export function GoogleButton({ next, label = 'Continue with Google' }: { next: string; label?: string }) {
  return (
    <a className="btn btn-block btn-lg" href={`/api/auth/google?next=${encodeURIComponent(next)}`}>
      <IconGoogle /> {label}
    </a>
  );
}

export function AuthSwitch({ children }: { children: React.ReactNode }) {
  return <p className="small muted" style={{ textAlign: 'center', marginTop: 18 }}>{children}</p>;
}

