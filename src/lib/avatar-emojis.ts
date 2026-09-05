/** Готовые эмодзи-аватарки с фирменными градиентами в стиле Telegram */
export type EmojiAvatar = {
  id: string;
  emoji: string;
  /** CSS-градиент фона */
  bg: string;
};

/** Мягкие «телеграмные» градиенты: радиальное свечение сверху + плавный переход */
const tg = (from: string, to: string) =>
  `radial-gradient(circle at 30% 25%, rgba(255,255,255,.35), transparent 55%), linear-gradient(150deg, ${from}, ${to})`;

export const EMOJI_AVATARS: EmojiAvatar[] = [
  { id: "book", emoji: "📚", bg: tg("#7c8cf8", "#5b5bd6") },
  { id: "cap", emoji: "🎓", bg: tg("#4fc3f7", "#3a7bd5") },
  { id: "pencil", emoji: "✏️", bg: tg("#ffb75e", "#ed4264") },
  { id: "brain", emoji: "🧠", bg: tg("#f783ac", "#a855f7") },
  { id: "star", emoji: "⭐", bg: tg("#ffe259", "#ffa751") },
  { id: "rocket", emoji: "🚀", bg: tg("#6ab7ff", "#3b6fd4") },
  { id: "owl", emoji: "🦉", bg: tg("#5eead4", "#0d9488") },
  { id: "cat", emoji: "🐱", bg: tg("#fda4af", "#e11d48") },
  { id: "fox", emoji: "🦊", bg: tg("#fdba74", "#ea580c") },
  { id: "panda", emoji: "🐼", bg: tg("#cbd5e1", "#64748b") },
  { id: "globe", emoji: "🌍", bg: tg("#4ade80", "#0284c7") },
  { id: "math", emoji: "🧮", bg: tg("#bef264", "#16a34a") },
  { id: "music", emoji: "🎵", bg: tg("#c4b5fd", "#9333ea") },
  { id: "flask", emoji: "🧪", bg: tg("#67e8f9", "#0891b2") },
  { id: "fire", emoji: "🔥", bg: tg("#fca5a5", "#dc2626") },
  { id: "whale", emoji: "🐳", bg: tg("#7dd3fc", "#2563eb") },
  { id: "unicorn", emoji: "🦄", bg: tg("#f0abfc", "#c026d3") },
  { id: "koala", emoji: "🐨", bg: tg("#a5b4fc", "#6366f1") },
];

export function findEmojiAvatar(id: string | undefined | null): EmojiAvatar | null {
  if (!id) return null;
  return EMOJI_AVATARS.find((a) => a.id === id) ?? null;
}
