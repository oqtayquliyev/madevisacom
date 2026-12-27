import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { companyTables } from '@/lib/workspace.ts';
import { CompanyLogo } from '@/components/CompanyLogo.tsx';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ company: string }> }): Promise<Metadata> {
  const c = await companyTables((await params).company);
  return { title: c ? `${c.name} on MadeVisa` : 'Company not found' };
}

export default async function CompanyPage({ params }: { params: Promise<{ company: string }> }) {
  const c = await companyTables((await params).company);
  if (!c) notFound();
  return (
    <div className="wrap section">
      <header className="row row-wrap" style={{ ['--gap' as string]: '18px', alignItems: 'center', marginBottom: 28 }}>
        <CompanyLogo logoId={c.logoId} name={c.name} color={c.color} size={72} />
        <div>
          <p className="label small" style={{ margin: 0 }}>Company</p>
          <h1 className="h1" style={{ margin: 0 }}>{c.name}</h1>
          <p className="muted">{c.tables.length} public table{c.tables.length === 1 ? '' : 's'} on MadeVisa</p>
        </div>
      </header>
      <ul className="stack" style={{ ['--gap' as string]: '12px', listStyle: 'none', padding: 0 }}>
        {c.tables.map((t) => (
          <li key={t.slug} className="card row row-wrap" style={{ ['--gap' as string]: '12px', alignItems: 'center' }}>
            <div className="grow" style={{ minWidth: 220 }}>
              <Link className="strong" href={`/p/${t.slug}`}>{t.name}</Link>
              <p className="small muted" style={{ margin: 0 }}>{t.tagline}</p>
            </div>
            <span className={`pill${t.status === 'open' ? ' pill-ok' : ''}`}>{t.status}</span>
            <span className="small muted">{t.seats} roles · {t.createdAt.slice(0, 10)}</span>
            <Link className="btn btn-sm" href={`/p/${t.slug}/workspace`}>Board</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
