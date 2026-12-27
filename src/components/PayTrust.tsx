'use client';
// Trust row under every payment button: accepted cards, "Secure payment · Pay once · No subscription", the refund
// promise. CheckoutOverlay shows the same row in a popup while the browser is sent to the secure checkout.
import { useEffect, useState } from 'react';
import { useFormStatus } from 'react-dom';

// What Gumroad's checkout accepts. Each badge shows the official acceptance mark from /public/pay/<id>.svg when that
// file is present (download them from each brand's media kit), otherwise a neutral text badge.
const CARDS: [string, string][] = [
  ['visa', 'VISA'],
  ['mastercard', 'Mastercard'],
  ['amex', 'AMEX'],
  ['discover', 'Discover'],
  ['jcb', 'JCB'],
  ['paypal', 'PayPal'],
  ['applepay', 'Apple Pay'],
  ['googlepay', 'Google Pay'],
];

function Mark({ id, label }: { id: string; label: string }) {
  const [img, setImg] = useState(false);
  useEffect(() => {
    const probe = new Image();
    probe.onload = () => setImg(true);
    probe.src = `/pay/${id}.svg`;
  }, [id]);
  return (
    <li className={`pt-card pt-${id}${img ? ' pt-img' : ''}`} title={label}>
      {img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/pay/${id}.svg`} alt={label} height={22} />
      ) : (
        label
      )}
    </li>
  );
}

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
          <Mark key={id} id={id} label={label} />
        ))}
      </ul>
      <p className="pt-line">
        <Lock /> Secure payment <span aria-hidden="true">·</span> Pay once <span aria-hidden="true">·</span> No subscription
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

/** A popup while a payment form submits and the browser goes to the checkout. Put it inside the <form>. */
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
        <span className="pt-sub">You pay on Gumroad. You come back here as soon as the payment is confirmed.</span>
        <PayTrust />
      </div>
    </div>
  );
}
