'use client';
// Type a team budget and see what the client pays and what the professionals receive.
import { useState } from 'react';
import { feesFor, type FeeTier } from '@/lib/budget.ts';
import { money } from '@/lib/roles.ts';

export function FeeCalculator({ tiers, depositAboveCents, depositPercent }: { tiers: FeeTier[]; depositAboveCents: number; depositPercent: number }) {
  const [dollars, setDollars] = useState('1000');
  const budget = Math.max(0, Math.round((Number(dollars) || 0) * 100));
  const f = feesFor(budget, tiers);
  const clientFee = Math.round((budget * f.clientPct) / 100);
  const proFee = Math.round((budget * f.proPct) / 100);
  const total = budget + clientFee;
  const deposit = depositAboveCents > 0 && total > depositAboveCents ? Math.round((total * depositPercent) / 100) : 0;
  const share = (n: number) => `${total ? Math.max(2, Math.round((n / total) * 100)) : 0}%`;
  return (
    <div className="fc">
      <label className="fc-in">
        <span>Team budget</span>
        <span className="fc-field">
          $
          <input inputMode="decimal" value={dollars} onChange={(e) => setDollars(e.target.value.replace(/[^0-9.]/g, '').slice(0, 9))} aria-label="Team budget in dollars" />
        </span>
      </label>
      <div className="fc-bar" aria-hidden="true">
        <i className="fc-pro" style={{ width: share(budget - proFee) }} />
        <i className="fc-proFee" style={{ width: share(proFee) }} />
        <i className="fc-cFee" style={{ width: share(clientFee) }} />
      </div>
      <dl className="fc-rows">
        <div>
          <dt>
            <i className="fc-key fc-cFee" /> Client pays
          </dt>
          <dd className="hl">{money(total)}</dd>
        </div>
        <div>
          <dt>Service fee ({f.clientPct}%)</dt>
          <dd>{money(clientFee)}</dd>
        </div>
        <div>
          <dt>
            <i className="fc-key fc-pro" /> Professionals receive
          </dt>
          <dd className="up">{money(budget - proFee)}</dd>
        </div>
        <div>
          <dt>
            <i className="fc-key fc-proFee" /> Professional fee ({f.proPct}%)
          </dt>
          <dd>{money(proFee)}</dd>
        </div>
        {deposit ? (
          <div>
            <dt>Deposit to open the project</dt>
            <dd>{money(deposit)}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}
