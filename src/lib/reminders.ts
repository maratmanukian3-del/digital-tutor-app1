export function normalizeTelegramTarget(raw?: string): string | null {
  if (!raw) return null;
  let trimmed = raw.trim();
  if (!trimmed) return null;

  if (/^https?:\/\/t\.me\//i.test(trimmed)) {
    trimmed = trimmed.replace(/^https?:\/\/t\.me\//i, "").split(/[/?#]/)[0] ?? "";
  }
  trimmed = trimmed.replace(/^@+/, "").trim();
  if (!trimmed) return null;

  if (/^\+?\d[\d\s\-()]{5,}$/.test(trimmed)) {
    const digits = trimmed.replace(/\D/g, "");
    return digits.length >= 6 ? `+${digits}` : null;
  }

  if (/^[a-zA-Z0-9_]{3,64}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

export function buildTelegramUrl(text: string, rawContact?: string): string {
  const target = normalizeTelegramTarget(rawContact);
  const encodedText = encodeURIComponent(text);
  if (target) {
    return `https://t.me/${target}?text=${encodedText}`;
  }
  return `https://t.me/share/url?text=${encodedText}`;
}

export function formatReminderTemplate(template: string, vars: Record<string, string>): string {
  let result = template;
  for (const [key, val] of Object.entries(vars)) {
    result = result.replaceAll(`{${key}}`, val);
  }
  return result;
}
