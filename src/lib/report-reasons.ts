// Pure data, so client components can show the report reasons without importing server code.
export const REPORT_REASONS = {
  spam: 'Spam or advertising',
  scam: 'Scam, phishing or asking for money',
  abuse: 'Abusive or hateful',
  unsafe: 'Unsafe or illegal',
  off_platform: 'Trying to take the deal off WhoIsMoth',
  fake: 'Fake, copied or AI-generated work',
  payment_balance: 'Payment: the client has not paid the balance',
  payment_approved: 'Payment: approved work was not paid',
  payment_other: 'Payment: something else is wrong',
  other: 'Something else',
} as const;
