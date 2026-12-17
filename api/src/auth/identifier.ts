/** An email or a phone number, normalized so the same contact is always stored the same way. */
export type Identifier = { kind: "email"; value: string } | { kind: "phone"; value: string };

// Letters (any script, for Cyrillic domains), digits and the usual punctuation of addresses.
// Quotes, angle brackets and spaces are never accepted, so an "email" can't carry markup.
const EMAIL_RE = /^[\p{L}\p{N}._%+-]{1,64}@[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?(?:\.[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?)*\.\p{L}{2,}$/u;

/**
 * Accepts "Name@Mail.kz" → "name@mail.kz",
 * "+7 701 123-45-67", "87011234567", "7011234567" → "+77011234567",
 * and "+380 67 123 45 67", "067 123 45 67" → "+380671234567".
 */
export function parseIdentifier(raw: unknown): Identifier | null {
  if (typeof raw !== "string") return null;
  const s = raw.trim();
  if (!s || s.length > 254) return null;

  if (s.includes("@")) {
    const value = s.toLowerCase();
    return EMAIL_RE.test(value) ? { kind: "email", value } : null;
  }

  const compact = s.replace(/[\s()\-.]/g, "");
  if (!/^\+?\d+$/.test(compact)) return null;
  let digits = compact.replace(/^\+/, "");
  if (!compact.startsWith("+")) {
    // Ukraine: local "0XX XXX XX XX" and the old "8 0XX ..." mean +380.
    // Kazakh and Russian numbers never start with 0, so this can't take one of theirs.
    if (digits.length === 10 && digits.startsWith("0")) digits = "38" + digits;
    else if (digits.length === 11 && digits.startsWith("80")) digits = "3" + digits;
    // Kazakhstan and Russia: local "8XXXXXXXXXX" and bare 10-digit numbers mean +7
    else if (digits.length === 11 && digits.startsWith("8")) digits = "7" + digits.slice(1);
    else if (digits.length === 10) digits = "7" + digits;
  }
  if (digits.length < 10 || digits.length > 15) return null;
  return { kind: "phone", value: "+" + digits };
}

/** The User column that holds this kind of contact. */
export const fieldOf = (id: Identifier) => (id.kind === "email" ? "email" : "phone");
export const verifiedFieldOf = (id: Identifier) => (id.kind === "email" ? "emailVerifiedAt" : "phoneVerifiedAt");
