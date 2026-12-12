/**
 * Contact links for leads. Phone numbers in the CRM are mostly Indian and
 * often stored without a country code, so a bare 10-digit number (or one
 * with a leading 0) is treated as +91.
 */
const DEFAULT_COUNTRY_CODE = "91";

/** Digits only, with a country code — the form wa.me and tel: expect. */
export function normalizePhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let digits = raw.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("00")) digits = digits.slice(2); // 0091… international prefix
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1); // 0 98… trunk prefix
  if (digits.length === 10) digits = DEFAULT_COUNTRY_CODE + digits;
  return digits.length >= 8 ? digits : null;
}

export function whatsappUrl(phone: string | null | undefined, message?: string): string | null {
  const n = normalizePhone(phone);
  if (!n) return null;
  return `https://wa.me/${n}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}

export function telUrl(phone: string | null | undefined): string | null {
  const n = normalizePhone(phone);
  return n ? `tel:+${n}` : null;
}

export function mailtoUrl(email: string | null | undefined, subject?: string): string | null {
  const e = email?.trim();
  if (!e || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return null;
  return `mailto:${e}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`;
}
