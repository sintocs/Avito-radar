/**
 * Нормализация текста и сравнение описаний/отзывов.
 * Модуль намеренно не зависит от Node API, поэтому его можно тестировать в изоляции.
 */

/** Приводит строку к нижнему регистру, заменяет ё→е и оставляет только буквы/цифры. */
export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^a-zа-я0-9]+/gi, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function tokenize(input: string): string[] {
  const normalized = normalizeText(input);
  return normalized ? normalized.split(" ") : [];
}

/**
 * Лёгкий стеммер для русских слов: убирает частые окончания, латиницу и цифры не трогает.
 * Нужен для сопоставления «наушники» / «наушников», «Москве» / «Москва».
 */
const RU_ENDINGS = [
  "иями",
  "ями",
  "ами",
  "ыми",
  "ими",
  "ого",
  "его",
  "ому",
  "ему",
  "ых",
  "их",
  "ую",
  "юю",
  "ая",
  "яя",
  "ое",
  "ее",
  "ые",
  "ие",
  "ой",
  "ый",
  "ий",
  "ем",
  "ом",
  "ам",
  "ям",
  "ах",
  "ях",
  "ов",
  "ев",
  "ей",
  "ью",
  "ия",
  "ии",
  "а",
  "я",
  "ы",
  "и",
  "е",
  "у",
  "ю",
  "о",
  "ь",
];

export function stem(token: string): string {
  if (!/^[а-я]+$/.test(token)) return token;
  for (const ending of RU_ENDINGS) {
    if (token.length - ending.length >= 4 && token.endsWith(ending)) {
      return token.slice(0, -ending.length);
    }
  }
  return token;
}

export function stemTokenize(input: string): string[] {
  return tokenize(input).map(stem);
}

/** Шинглы (n-граммы подряд идущих токенов). */
export function buildShingles(tokens: string[], size = 3): Set<string> {
  const normalizedSize = Math.max(1, size);
  if (tokens.length === 0) return new Set();
  if (tokens.length < normalizedSize) return new Set([tokens.join(" ")]);
  const shingles = new Set<string>();
  for (let index = 0; index <= tokens.length - normalizedSize; index += 1) {
    shingles.add(tokens.slice(index, index + normalizedSize).join(" "));
  }
  return shingles;
}

export function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection += 1;
  }
  return intersection / (a.size + b.size - intersection);
}

/** Сходство двух текстов по шинглам, 0–1. */
export function textSimilarity(first: string, second: string, shingleSize = 3): number {
  const a = buildShingles(tokenize(first), shingleSize);
  const b = buildShingles(tokenize(second), shingleSize);
  return jaccardSimilarity(a, b);
}
