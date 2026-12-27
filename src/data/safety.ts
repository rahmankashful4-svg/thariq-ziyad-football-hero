const BLOCKED_WORDS = [
  'bodoh',
  'bangang',
  'babi',
  'sial',
  'pukimak',
  'pantat',
  'celaka',
  'shit',
  'fuck',
  'bitch',
  'idiot',
  'stupid',
  'asshole',
  'damn',
  'wtf',
];

export function sanitizeSafeText(input: string, maxLen = 28): { clean: string; blocked: boolean } {
  const trimmed = input.trim().slice(0, maxLen);
  const lower = trimmed.toLowerCase();
  const hasBadWord = BLOCKED_WORDS.some((word) => lower.includes(word));
  if (hasBadWord) {
    return { clean: '', blocked: true };
  }
  return { clean: trimmed, blocked: false };
}

export const SAFE_QUICK_CHAT_MESSAGES = [
  'Jom main perlawanan sekarang! ⚽',
  'Cantik gol tadi! 🔥',
  'Hantaran mantap kawan! 👏',
  'Jom masuk bilik 2v2!',
  'Siapa berani lawan penalti? 🥅',
  'GG! Permainan yang hebat! 🏆',
  'Tahniah naik rank!',
  'Jom mula liga minggu ini!',
];

export const NAME_CHANGE_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

export function getNameCooldownDays(lastChangedAt: number | null): number {
  if (!lastChangedAt) return 0;
  const diff = NAME_CHANGE_COOLDOWN_MS - (Date.now() - lastChangedAt);
  if (diff <= 0) return 0;
  return Math.ceil(diff / (24 * 60 * 60 * 1000));
}
