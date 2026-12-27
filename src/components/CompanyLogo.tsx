// A company's logo on table, workspace and company pages: the uploaded logo, or an initial on the brand colour.
export function CompanyLogo({ logoId, name, color, size = 48 }: { logoId: string | null; name: string; color?: string; size?: number }) {
  const bg = color && /^#[0-9a-f]{6}$/i.test(color) ? color : '#1b1a21';
  if (logoId) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/api/uploads/${logoId}`} alt={`${name} logo`} width={size} height={size} style={{ width: size, height: size, borderRadius: 12, objectFit: 'contain', background: '#fff', border: '1px solid var(--line)' }} />;
  }
  return (
    <span aria-hidden style={{ width: size, height: size, borderRadius: 12, background: bg, color: '#fff', display: 'grid', placeItems: 'center', fontFamily: 'var(--display)', fontWeight: 700, fontSize: size * 0.45, flex: 'none' }}>
      {(name.trim()[0] ?? '?').toUpperCase()}
    </span>
  );
}
