import { normalizeText, stem, tokenize } from "./text";

/**
 * Группы синонимов для поиска: русские названия, транслит, сокращения.
 * Все значения должны быть в нормализованном виде (нижний регистр, ё→е).
 */
const SYNONYM_GROUPS: string[][] = [
  ["iphone", "айфон", "ифон", "айф"],
  ["ipad", "айпад", "ипад"],
  ["macbook", "макбук", "мак"],
  ["airpods", "аирподс", "айрподс", "airpod"],
  ["playstation", "плейстейшн", "ps", "пс", "плойка"],
  ["ps5", "пс5", "playstation5"],
  ["nintendo", "нинтендо"],
  ["switch", "свитч"],
  ["samsung", "самсунг"],
  ["dyson", "дайсон"],
  ["xm5", "1000xm5"],
  ["bike", "велосипед", "байк", "вел"],
  ["watch", "часы"],
  ["laptop", "ноутбук", "ноут"],
  ["smartphone", "смартфон", "телефон"],
  ["headphones", "наушники", "headphone"],
  ["console", "приставка", "консоль"],
  ["camera", "фотоаппарат", "камера"],
  ["tv", "телевизор", "television"],
  ["pro", "про"],
  ["max", "макс"],
  ["mini", "мини"],
  ["plus", "плюс"],
  ["ultra", "ультра"],
  ["slim", "слим"],
  ["detect", "детект"],
  ["oled", "олед"],
];

const GROUP_BY_STEM = new Map<string, Set<string>>();

for (const group of SYNONYM_GROUPS) {
  const stems = new Set(group.map((token) => stem(normalizeText(token))));
  for (const value of stems) {
    const existing = GROUP_BY_STEM.get(value);
    if (existing) {
      for (const item of stems) existing.add(item);
    } else {
      GROUP_BY_STEM.set(value, new Set(stems));
    }
  }
}

/** Все варианты токена (включая сам токен), уже приведённые к основе. */
export function tokenVariants(token: string): string[] {
  const normalized = stem(normalizeText(token));
  const group = GROUP_BY_STEM.get(normalized);
  if (!group) return normalized ? [normalized] : [];
  return [...group];
}

/** Совпадают ли два токена с учётом синонимов. */
export function tokensMatch(first: string, second: string): boolean {
  const variants = new Set(tokenVariants(first));
  if (variants.size === 0) return false;
  return tokenVariants(second).some((variant) => variants.has(variant));
}

/**
 * Ищет токен запроса в наборе токенов текста.
 * Для составных моделей вида 1000xm5 достаточно точного совпадения,
 * поэтому substring-сравнение не используется — оно даёт ложные срабатывания.
 */
export function findTokenMatch(queryToken: string, targetTokens: string[]): boolean {
  const variants = tokenVariants(queryToken);
  if (variants.length === 0) return false;
  const targetVariants = new Set<string>();
  for (const token of targetTokens) {
    for (const variant of tokenVariants(token)) targetVariants.add(variant);
  }
  return variants.some((variant) => targetVariants.has(variant));
}

/** Категории, к которым относится слово из запроса. */
const CATEGORY_SYNONYMS: Record<string, string[]> = {
  smartphones: ["iphone", "айфон", "смартфон", "телефон", "samsung", "самсунг", "galaxy", "pixel", "xiaomi", "redmi"],
  laptops: ["macbook", "макбук", "ноутбук", "ноут", "laptop", "thinkpad", "lenovo", "asus"],
  gaming: ["playstation", "плейстейшн", "ps", "пс", "ps5", "пс5", "приставка", "консоль", "nintendo", "switch", "свитч", "xbox"],
  audio: ["наушники", "airpods", "аирподс", "wh", "xm5", "1000xm5", "колонка", "аудио"],
  tablets: ["ipad", "айпад", "планшет", "tablet"],
  appliances: ["dyson", "дайсон", "пылесос", "кофемашина", "бытовая"],
  bikes: ["велосипед", "байк", "bike", "вел"],
  photo: ["фотоаппарат", "камера", "camera", "canon", "nikon", "объектив", "a7", "alpha"],
  watches: ["часы", "watch", "смартчасы"],
  other: [],
};

const CATEGORY_STEM_MAP = new Map<string, string[]>();

for (const [category, synonyms] of Object.entries(CATEGORY_SYNONYMS)) {
  for (const synonym of synonyms) {
    const key = stem(normalizeText(synonym));
    const current = CATEGORY_STEM_MAP.get(key) ?? [];
    if (!current.includes(category)) current.push(category);
    CATEGORY_STEM_MAP.set(key, current);
  }
}

/** Возвращает категории, на которые указывают токены текста. */
export function detectCategories(input: string): Record<string, number> {
  const scores: Record<string, number> = {};
  for (const token of tokenize(input)) {
    for (const variant of tokenVariants(token)) {
      const categories = CATEGORY_STEM_MAP.get(variant);
      if (!categories) continue;
      for (const category of categories) {
        scores[category] = (scores[category] ?? 0) + 1;
      }
    }
  }
  return scores;
}

/** Слова, которые лишь задают категорию и не обязаны попадать в заголовок. */
export const GENERIC_CATEGORY_TOKENS = new Set(
  [
    "смартфон",
    "телефон",
    "ноутбук",
    "ноут",
    "приставка",
    "консоль",
    "наушники",
    "планшет",
    "велосипед",
    "часы",
    "камера",
    "фотоаппарат",
    "кофемашина",
    "пылесос",
    "техника",
    "аудио",
  ].map((token) => stem(normalizeText(token))),
);

export function isGenericCategoryToken(token: string): boolean {
  return GENERIC_CATEGORY_TOKENS.has(stem(normalizeText(token)));
}
