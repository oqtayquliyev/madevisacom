// Link safety for product URLs and evidence links: no private addresses, no URL shorteners that hide the
// destination, no credentials in the address, no look-alike (punycode) hosts. Pure, no network.
import net from 'node:net';
import { isPrivateAddress } from './ownership.ts';

const SHORTENERS = new Set(['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly', 'rebrand.ly', 'cutt.ly', 'shorturl.at', 'tiny.cc', 'rb.gy', 'lnkd.in', 'adf.ly']);

/** A reason the link should not be accepted, or null. */
export function linkProblem(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return 'That link is not a valid address.';
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return 'Links must start with https://.';
  if (u.username || u.password) return 'Links cannot contain a username or password.';
  const host = u.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.localhost')) return 'That address points to a private network.';
  if (net.isIP(host.replace(/^\[|\]$/g, '')) && isPrivateAddress(host.replace(/^\[|\]$/g, ''))) return 'That address points to a private network.';
  if (net.isIP(host)) return 'Use the product’s domain name, not a raw IP address.';
  if (host.split('.').some((l) => l.startsWith('xn--'))) return 'Look-alike (punycode) domains are not accepted. Use the plain domain.';
  if (SHORTENERS.has(host.replace(/^www\./, ''))) return 'Link shorteners hide where a link goes. Paste the full address.';
  return null;
}
