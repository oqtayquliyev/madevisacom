'use client';
// Trust row under every payment button: accepted cards/wallets (rendered cleanly without probing missing /pay/*.svg files),
// "Secure payment · Pay once · No subscription", and the refund promise.
import { useFormStatus } from 'react-dom';

// Accepted payment methods on Whop Checkout.
const CARDS: [string, string][] = [
  ['visa', 'VISA'],
  ['mastercard', 'Mastercard'],
  ['amex', 'AMEX'],
  ['discover', 'Discover'],
  ['applepay', 'Apple Pay'],
  ['googlepay', 'Google Pay'],
  ['paypal', 'PayPal'],
  ['cashapp', 'Cash App'],
];

function Lock() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
function Shield() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3z" />
      <path d="M8.5 12l2.5 2.5 4.5-5" />
    </svg>
  );
}

export function PayTrust({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`pt${compact ? ' pt-compact' : ''}`}>
      <ul className="pt-cards" aria-label="Accepted payment methods">
        {CARDS.map(([id, label]) => (
          <li key={id} className={`pt-card pt-${id}`} title={label}>
            {label}
          </li>
        ))}
      </ul>
      <p className="pt-line">
        <Lock /> Secure checkout <span aria-hidden="true">·</span> Pay once <span aria-hidden="true">·</span> No subscription
      </p>
      <p className="pt-refund">
        <Shield /> Held until you approve the work. Unfilled roles are refunded in full.
      </p>
      <p className="pt-help">
        Problem with a payment? <a className="link" href="/contact" target="_blank" rel="noopener">Get in touch</a> and we sort it out the same day.
      </p>
    </div>
  );
}

/** A popup while a payment form submits and the browser goes to Whop checkout. Put it inside the <form>. */
export function CheckoutOverlay({ amount }: { amount?: string }) {
  const { pending } = useFormStatus();
  if (!pending) return null;
  return <CheckoutPopup amount={amount} />;
}

export function CheckoutPopup({ amount }: { amount?: string }) {
  return (
    <div className="pt-overlay" role="status" aria-live="polite">
      <div className="pt-pop">
        <span className="pt-spin" aria-hidden="true" />
        <b>Redirecting to secure checkout{amount ? ` · ${amount}` : ''}</b>
        <span className="pt-sub">You pay safely on Whop. You come back here as soon as the payment is confirmed.</span>
        <PayTrust />
      </div>
    </div>
  );
}
