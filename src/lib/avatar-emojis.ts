/** Готовые эмодзи-аватарки с фирменными градиентами */
export type EmojiAvatar = {
  id: string;
  emoji: string;
  /** CSS-градиент фона */
  bg: string;
};

export const EMOJI_AVATARS: EmojiAvatar[] = [
  { id: "book", emoji: "📚", bg: "linear-gradient(135deg,#6366f1,#a855f7)" },
  { id: "cap", emoji: "🎓", bg: "linear-gradient(135deg,#0ea5e9,#6366f1)" },
  { id: "pencil", emoji: "✏️", bg: "linear-gradient(135deg,#f59e0b,#ef4444)" },
  { id: "brain", emoji: "🧠", bg: "linear-gradient(135deg,#ec4899,#8b5cf6)" },
  { id: "star", emoji: "⭐", bg: "linear-gradient(135deg,#facc15,#f97316)" },
  { id: "rocket", emoji: "🚀", bg: "linear-gradient(135deg,#3b82f6,#06b6d4)" },
  { id: "owl", emoji: "🦉", bg: "linear-gradient(135deg,#14b8a6,#0f766e)" },
  { id: "cat", emoji: "🐱", bg: "linear-gradient(135deg,#fb7185,#f43f5e)" },
  { id: "fox", emoji: "🦊", bg: "linear-gradient(135deg,#fb923c,#ea580c)" },
  { id: "panda", emoji: "🐼", bg: "linear-gradient(135deg,#94a3b8,#475569)" },
  { id: "globe", emoji: "🌍", bg: "linear-gradient(135deg,#22c55e,#0ea5e9)" },
  { id: "math", emoji: "🧮", bg: "linear-gradient(135deg,#a3e635,#16a34a)" },
  { id: "music", emoji: "🎵", bg: "linear-gradient(135deg,#8b5cf6,#d946ef)" },
  { id: "flask", emoji: "🧪", bg: "linear-gradient(135deg,#06b6d4,#22d3ee)" },
  { id: "fire", emoji: "🔥", bg: "linear-gradient(135deg,#ef4444,#f59e0b)" },
];

export function findEmojiAvatar(id: string | undefined | null): EmojiAvatar | null {
  if (!id) return null;
  return EMOJI_AVATARS.find((a) => a.id === id) ?? null;
}
