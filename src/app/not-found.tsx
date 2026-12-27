import Link from 'next/link';
import { MothMark } from '@/components/Brand.tsx';

export default function NotFound() {
  return (
    <div className="wrap section" style={{ textAlign: 'center', maxWidth: 520 }}>
      <div style={{ display: 'grid', placeItems: 'center', marginBottom: 18 }}>
        <MothMark size={56} />
      </div>
      <h1 className="h2">Nothing at this table</h1>
      <p className="muted" style={{ marginTop: 8 }}>
        The page does not exist, or it is private.
      </p>
      <p style={{ marginTop: 20 }}>
        <Link className="btn btn-ember" href="/">
          See open tables
        </Link>
      </p>
    </div>
  );
}
