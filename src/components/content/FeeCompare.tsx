'use client';
// Interactive fee comparison: pick the value of the work and the number of people you hire, see what the client pays
// and what professionals keep on each platform.
import { useState } from 'react';
import { FEES_CHECKED, platformModels, takeRate } from '@/lib/content/competitors.ts';

const fmt = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;

export function FeeCompare({ clientPct, proPct, initial = 2000, focus }: { clientPct: number; proPct: number; initial?: number; focus?: string }) {
  const [work, setWork] = useState(initial);
  const [hires, setHires] = useState(3);
  const models = platformModels(clientPct, proPct).filter((m) => !focus || m.key === 'whoismoth' || m.key === focus);
  const rows = models.map((m) => {
    const each = work / hires;
    const client = Array.from({ length: hires }, () => m.clientPays(each)).reduce((a, b) => a + b, 0) - (m.key === 'toptal' ? 79 * (hires - 1) : 0);
    const pro = m.proGets(each) * hires;
    return { m, client, pro, take: client ? ((client - pro) / client) * 100 : 0 };
  });
  const max = Math.max(...rows.map((r) => r.client));
  const best = rows.reduce((a, b) => (b.pro / b.client > a.pro / a.client ? b : a));
  return (
    <div className="fcx">
      <div className="fcx-controls">
        <label>
          <span>Value of the work</span>
          <b>{fmt(work)}</b>
          <input type="range" min={200} max={20000} step={100} value={work} onChange={(e) => setWork(Number(e.target.value))} aria-label="Value of the work in dollars" />
        </label>
        <label>
          <span>People on the project</span>
          <b>
            {hires} {hires === 1 ? 'professional' : 'professionals'}
          </b>
          <input type="range" min={1} max={8} step={1} value={hires} onChange={(e) => setHires(Number(e.target.value))} aria-label="Number of professionals" />
        </label>
      </div>
      <ul className="fcx-rows">
        {rows.map((r) => (
          <li key={r.m.key} className={r.m.key === 'whoismoth' ? 'us' : ''}>
            <div className="fcx-name">
              <b>{r.m.name}</b>
              <i>{Math.round(r.take * 10) / 10}% kept by the platform</i>
            </div>
            <div className="fcx-track" aria-hidden="true">
              <span className="fcx-pro" style={{ width: `${(r.pro / max) * 100}%` }} />
              <span className="fcx-fee" style={{ width: `${((r.client - r.pro) / max) * 100}%` }} />
            </div>
            <dl className="fcx-nums">
              <div>
                <dt>Client pays</dt>
                <dd>{fmt(r.client)}</dd>
              </div>
              <div>
                <dt>Team keeps</dt>
                <dd className="up">{fmt(r.pro)}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
      <p className="fcx-legend">
        <span>
          <i className="fcx-key fcx-pro" /> Goes to the professionals
        </span>
        <span>
          <i className="fcx-key fcx-fee" /> Platform fees and markup
        </span>
        <span className="fcx-best">Most of the money reaches the team on: {best.m.name}</span>
      </p>
      <p className="fcx-src">
        Typical published fees, checked {FEES_CHECKED}. Upwork: about 5% client fee plus a contract fee per hire, about 10% freelancer fee. Fiverr: 5.5% buyer fee, 20% seller fee. Toptal: markup not published; a 40% estimate and the $79 monthly subscription are used. Your exact fees depend on plan and payment method. Platform take for the selected budget on one hire: {models.map((m) => `${m.name} ${takeRate(m, work)}%`).join(', ')}.
      </p>
    </div>
  );
}
