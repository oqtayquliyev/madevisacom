import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Refunds and money rules', description: 'When creators get money back, when reviewers get paid, and how disputes work.' };

export default function Refunds() {
  return (
    <div className="wrap wrap-narrow section stack prose" style={{ ['--gap' as string]: '18px' }}>
      <h1 className="h2">Refunds and money rules</h1>
      <p className="lead">Short and plain. These are the rules the platform follows, for creators and for reviewers.</p>

      <h2 className="h3">If you are a client</h2>
      <ul>
        <li><b>Business invoices (Payoneer).</b> Companies can pay by a Payoneer payment request instead of card checkout. You pay MadeVisa for a professional service package (the review, design, development and testing work at your table); MadeVisa pays the professionals who deliver it. The same refund rules apply.</li>
        <li><b>Nobody hired.</b> Until someone takes a seat you can cancel the table from its page. Everything you paid comes back: an admin refunds it to your original payment method.</li>
        <li><b>Deposits.</b> Budgets above the deposit threshold are paid in two parts: a deposit that opens the table and the balance once the work is done. Rewards you approve beyond the deposit are released to the professionals when the balance is paid.</li>
        <li><b>Seats nobody fills.</b> When your deadline passes (after one automatic 3-day extension if the table had no takers), the money for empty seats returns to you as <b>platform credit</b>. Credit pays for your next table at once. You can also ask for a <b>cash refund</b> to your original payment method from the Earnings page; an admin processes it, usually within 5 business days.</li>
        <li><b>Rejected takes.</b> If a rejection is overturned on appeal, the take is paid. If you reject for a listed reason and it stands, the seat’s money returns to you as credit.</li>
        <li><b>Partial outcomes.</b> If an admin proposes a middle way and both sides accept, the reviewer gets the agreed percentage and the rest returns to you as credit.</li>
        <li><b>Approved work is not refundable.</b> Once you approve a take (or it approves itself after 5 days) the reviewer has earned it. Disagreeing with a take’s opinion is not a reason to reject it.</li>
        <li><b>Your payment is refunded by the card processor.</b> If the payment itself is refunded or charged back, the table closes and rewards still inside the clearing window are voided.</li>
      </ul>

      <h2 className="h3">If you are a reviewer</h2>
      <ul>
        <li><b>Clearing.</b> Approved money waits <b>7 days</b> (new accounts and the first 3 tables of a new creator), <b>5</b> (Established), <b>3</b> (Trusted) or <b>2</b> (Pro) before it becomes payable, so refunds and fraud can be caught.</li>
        <li><b>Payouts</b> go out every Friday for balances of at least $20, once you have a legal name and country in Settings. Large payouts need a second admin to approve.</li>
        <li><b>Appeals.</b> You have 7 days to appeal a rejection. The client may reverse it within 5 days; otherwise an admin may propose a middle way (2 days, both sides must accept) or decide.</li>
        <li><b>Fraud.</b> Money can be clawed back after clearing only for proven fraud, such as copied or undisclosed AI work.</li>
      </ul>

      <p className="small muted">Questions or something wrong? <Link className="link" href="/bug">Report it</Link> or <Link className="link" href="/contact">contact us</Link>.</p>
    </div>
  );
}
