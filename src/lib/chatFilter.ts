// What may be said in table chats and proposals. Pure, so it is easy to test. The goal is a friendly place: no links or contact
// details (deals stay on WhoIsMoth, where the money is protected), no insults, no shouting, no flooding.

export const CHAT_MAX = 200;

const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's', '!': 'i' };
const BAD = ['fuck', 'shit', 'bitch', 'asshole', 'cunt', 'dick', 'pussy', 'bastard', 'slut', 'whore', 'nigger', 'nigga', 'faggot', 'retard', 'rape', 'kys'];
const OFF_PLATFORM = /\b(paypal|venmo|cash\s?app|zelle|telegram|whatsapp|wechat|signal|skype|discord|crypto|bitcoin|usdt|western\s?union|wire\s+(me|transfer))\b/i;

function normalise(s: string): string {
  return s
    .toLowerCase()
    .replace(/[0134579@$!]/g, (c) => LEET[c] ?? c)
    .replace(/(.)\1{2,}/g, '$1$1');
}

export type ChatCheck = { ok: true; text: string } | { ok: false; error: string; strike: boolean };

/** `previous` is this person's last message in the channel, to stop copy-paste flooding. */
export function checkMessage(raw: unknown, previous?: string | null, siteHost: string | null = null, max = CHAT_MAX): ChatCheck {
  if (typeof raw !== 'string') return { ok: false, error: 'Write a message first.', strike: false };
  const text = raw.replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!text) return { ok: false, error: 'Write a message first.', strike: false };
  if (text.length > max) return { ok: false, error: `Keep it under ${max} characters.`, strike: false };
  void siteHost;
  const rest = text;
  if (/(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|co|me|ly|app|dev|xyz|ru|cn|info|biz|link|gg|to|tv)\b)/i.test(rest)) return { ok: false, error: 'Links are not allowed in chat. Share files and links through tasks or milestones.', strike: true };
  if (/[a-z0-9._%+-]+\s?(@|\(at\)|\[at\])\s?[a-z0-9-]+\s?(\.|\(dot\)|\[dot\])\s?[a-z]{2,}/i.test(rest)) return { ok: false, error: 'Do not share email addresses here.', strike: true };
  const digits = rest.replace(/\D/g, '');
  if (digits.length >= 7) return { ok: false, error: 'Do not share phone numbers or long numbers here.', strike: true };
  if (OFF_PLATFORM.test(rest)) return { ok: false, error: 'Keep deals on WhoIsMoth so the money stays protected. Off-platform payment and chat apps are not allowed.', strike: true };
  const norm = normalise(rest);
  for (const w of BAD) if (new RegExp(`(^|[^a-z])${w}(s|ed|ing)?($|[^a-z])`).test(norm)) return { ok: false, error: 'Please keep it friendly.', strike: true };
  if (/(.)\1{6,}/.test(rest)) return { ok: false, error: 'That looks like spam. Try normal words.', strike: true };
  const words = rest.toLowerCase().split(' ');
  const counts = new Map<string, number>();
  for (const w of words) counts.set(w, (counts.get(w) ?? 0) + 1);
  if (words.length >= 5 && Math.max(...counts.values()) > words.length * 0.6) return { ok: false, error: 'That looks like spam. Try normal words.', strike: true };
  const letters = rest.replace(/[^A-Za-z]/g, '');
  if (letters.length >= 12 && letters.replace(/[^A-Z]/g, '').length / letters.length > 0.7) return { ok: false, error: 'No shouting, please.', strike: false };
  if (previous && previous.trim().toLowerCase() === text.toLowerCase()) return { ok: false, error: 'You just said that.', strike: false };
  return { ok: true, text };
}
