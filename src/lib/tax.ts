// Tax information before payouts, modelled on how large freelance marketplaces handle it: US persons certify a
// W-9 (SSN, ITIN or EIN), everyone else certifies a W-8BEN (foreign tax id from their country of residence).
// Payouts stay on hold until the form is complete. The tax id is stored encrypted; only its last 4 characters
// are ever displayed. This is a record for payouts and reporting, not tax advice.
import { getDb, nowIso } from './db.ts';
import { encryptSecret } from './crypto.ts';
import { audit } from './audit.ts';
import { COUNTRIES } from './countries.ts';

export type TaxForm = 'W-9' | 'W-8BEN';
export type TaxInfo = { form: TaxForm | ''; name: string; address: string; country: string; last4: string; signedAt: string | null };

export function formFor(country: string): TaxForm {
  return country === 'US' ? 'W-9' : 'W-8BEN';
}

export function cleanTaxId(form: TaxForm, raw: unknown): string | null {
  const v = typeof raw === 'string' ? raw.replace(/[\s.-]/g, '').toUpperCase() : '';
  if (form === 'W-9') return /^\d{9}$/.test(v) ? v : null; // SSN, ITIN or EIN: nine digits
  return /^[A-Z0-9]{4,30}$/.test(v) ? v : null;
}

export async function saveTaxInfo(
  userId: string,
  input: { name?: unknown; address?: unknown; country?: unknown; taxId?: unknown; certify?: unknown },
  now = new Date(),
): Promise<{ ok: true; form: TaxForm } | { ok: false; error: string; field?: string }> {
  const country = typeof input.country === 'string' && COUNTRIES.some(([c]) => c === input.country) ? input.country : null;
  if (!country) return { ok: false, field: 'country', error: 'Pick your country of tax residence.' };
  const form = formFor(country);
  const name = typeof input.name === 'string' ? input.name.replace(/\s+/g, ' ').trim() : '';
  if (name.length < 3 || name.length > 120) return { ok: false, field: 'name', error: 'Enter your full legal name (or your business name) as on your tax records.' };
  const address = typeof input.address === 'string' ? input.address.replace(/\s+/g, ' ').trim() : '';
  if (address.length < 8 || address.length > 300) return { ok: false, field: 'address', error: 'Enter your permanent residence address.' };
  const id = cleanTaxId(form, input.taxId);
  if (!id) return { ok: false, field: 'taxId', error: form === 'W-9' ? 'Enter your 9-digit SSN, ITIN or EIN.' : 'Enter the tax identification number from your country of residence (4–30 letters or digits).' };
  if (!(input.certify === true || input.certify === 'on')) return { ok: false, field: 'certify', error: `Confirm the ${form} certification: the information is correct and you are the person or business named.` };
  const db = await getDb();
  await db.run(
    'UPDATE users SET tax_form = ?, tax_name = ?, tax_address = ?, tax_country = ?, tax_id_enc = ?, tax_id_last4 = ?, tax_signed_at = ?, tax_form_at = ? WHERE id = ?',
    [form, name, address, country, encryptSecret(id), id.slice(-4), nowIso(now), nowIso(now), userId],
  );
  await audit('tax.certified', userId, { form, country }, db);
  return { ok: true, form };
}

export async function taxInfo(userId: string): Promise<TaxInfo> {
  const db = await getDb();
  const r = await db.get<{ tax_form: string; tax_name: string; tax_address: string; tax_country: string; tax_id_last4: string; tax_signed_at: string | null }>(
    'SELECT tax_form, tax_name, tax_address, tax_country, tax_id_last4, tax_signed_at FROM users WHERE id = ?',
    [userId],
  );
  return { form: (r?.tax_form as TaxForm) || '', name: r?.tax_name ?? '', address: r?.tax_address ?? '', country: r?.tax_country ?? '', last4: r?.tax_id_last4 ?? '', signedAt: r?.tax_signed_at ?? null };
}
