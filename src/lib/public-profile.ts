export type PublicProfileData = {
  /** идентификатор аккаунта */
  uid?: string;
  /** предмет (null — скрыто) */
  subj?: string | null;
  /** ISO даты начала преподавания */
  since?: string;
  /** нагрузка по дням недели пн…вс (null — скрыто) */
  week?: number[] | null;
  /** имя / никнейм */
  n: string;
  /** город */
  c: string;
  /** о себе */
  b: string;
  /** аватар (data-URL) */
  a: string;
  /** id эмодзи-аватарки */
  ae?: string;
  /** профиль публичный */
  pub: boolean;
  /** валюта */
  cur: string;
  /** учеников (null — скрыто) */
  s: number | null;
  /** часов в месяц */
  h: number | null;
  /** доход за месяц */
  i: number | null;
  /** email */
  e: string;
  /** телефон */
  p: string;
};

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(input: string): string {
  const pad = input.length % 4 ? "=".repeat(4 - (input.length % 4)) : "";
  const bin = atob(input.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodePublicProfile(data: PublicProfileData): string {
  try {
    return toBase64Url(JSON.stringify(data));
  } catch {
    return "";
  }
}

export function decodePublicProfile(hash: string): PublicProfileData | null {
  try {
    const raw = hash.replace(/^#/, "");
    if (!raw) return null;
    return JSON.parse(fromBase64Url(raw)) as PublicProfileData;
  } catch {
    return null;
  }
}
