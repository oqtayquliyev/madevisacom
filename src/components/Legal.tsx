export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  const operator = process.env.OPERATOR_NAME || 'the operator of WHOISMOTH';
  return (
    <div className="wrap wrap-narrow section prose">
      <h1 className="h2" style={{ marginBottom: 8 }}>
        {title}
      </h1>
      <p className="small muted" style={{ marginBottom: 24 }}>
        Operated by {operator}. Draft text: have it reviewed for your jurisdiction before launch.
      </p>
      <div className="prose">{children}</div>
    </div>
  );
}
