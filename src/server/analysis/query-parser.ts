import { CATEGORIES, CONDITIONS } from "../../lib/constants";
import type { Condition, ListingCategory, ParsedQuery } from "../../lib/types";
import { detectCategories, isGenericCategoryToken } from "./synonyms";
import { normalizeText, stem, tokenize } from "./text";

const AMOUNT_PATTERN = "(\\d{1,3}(?:[ \\u00a0]\\d{3})+|\\d{1,9})";
const PRICE_SUFFIX_PATTERN = "(?:\\s*(к|тыс\\.?|тысяч[а-яё]*|руб[а-яё]*|р\\.?|₽))?";

const MAX_PRICE_RE = new RegExp(
  `(?:до|не\\s+дороже|не\\s+более|максимум|макс\\.?|бюджет(?:\\s+до)?)\\s+${AMOUNT_PATTERN}${PRICE_SUFFIX_PATTERN}`,
  "i",
);
const MIN_PRICE_RE = new RegExp(
  `(?:от|минимум|не\\s+дешевле|начиная\\s+с)\\s+${AMOUNT_PATTERN}${PRICE_SUFFIX_PATTERN}`,
  "i",
);
const BARE_PRICE_RE = new RegExp(`${AMOUNT_PATTERN}\\s*(к|тыс\\.?|тысяч[а-яё]*|руб[а-яё]*|р\\.?|₽)`, "i");

const STOP_WORDS = new Set(
  [
    "в",
    "на",
    "и",
    "с",
    "со",
    "по",
    "для",
    "из",
    "за",
    "не",
    "без",
    "или",
    "а",
    "но",
    "как",
    "купить",
    "куплю",
    "продам",
    "продаю",
    "продается",
    "продаётся",
    "ищу",
    "нужен",
    "нужна",
    "нужно",
    "недорого",
    "дешево",
    "дёшево",
    "рублей",
    "рубль",
    "руб",
    "тыс",
    "тысяч",
    "тысячи",
    "цена",
    "цену",
    "стоимость",
    "бюджет",
    "торг",
    "срочно",
    "только",
    "сегодня",
    "гб",
    "тб",
    "мм",
    "дюйм",
    "дюймов",
    "шт",
    "штук",
    "бу",
    "б",
    "у",
  ].map((token) => normalizeText(token)),
);

const CITY_STEMS: Array<{ city: string; stems: string[] }> = [
  { city: "Москва", stems: ["москв", "москва"] },
  { city: "Санкт-Петербург", stems: ["санкт", "петербург", "питер", "спб"] },
  { city: "Казань", stems: ["казан"] },
  { city: "Екатеринбург", stems: ["екатеринбург"] },
  { city: "Новосибирск", stems: ["новосибирск"] },
  { city: "Краснодар", stems: ["краснодар"] },
  { city: "Нижний Новгород", stems: ["нижн", "новгород"] },
  { city: "Химки", stems: ["химк"] },
  { city: "Балашиха", stems: ["балаших"] },
  { city: "Сочи", stems: ["сочи"] },
  { city: "Воронеж", stems: ["воронеж"] },
  { city: "Ростов-на-Дону", stems: ["ростов"] },
];

const SYNONYM_NOTES: Array<{ token: string; note: string }> = [
  { token: "айфон", note: "«Айфон» сопоставляем с «iPhone»" },
  { token: "макбук", note: "«Макбук» сопоставляем с «MacBook»" },
  { token: "пс5", note: "«ПС5» сопоставляем с «PlayStation 5»" },
  { token: "свитч", note: "«Свитч» сопоставляем с «Nintendo Switch»" },
  { token: "аирподс", note: "«Аирподс» сопоставляем с «AirPods»" },
  { token: "айпад", note: "«Айпад» сопоставляем с «iPad»" },
];

function formatRub(value: number): string {
  return `${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(value)} ₽`;
}

function parseAmount(raw: string, suffix?: string): number | null {
  const numeric = Number(raw.replace(/[\s\u00a0]/g, "").replace(/\./g, ""));
  if (!Number.isFinite(numeric) || numeric <= 0) return null;
  const normalizedSuffix = normalizeText(suffix ?? "");
  const multiplier = /^(к|тыс)/.test(normalizedSuffix) ? 1000 : 1;
  const value = Math.round(numeric * multiplier);
  if (value < 1 || value > 100_000_000) return null;
  return value;
}

interface PriceExtraction {
  minPrice?: number;
  maxPrice?: number;
  cleaned: string;
  notes: string[];
}

function extractPrices(source: string): PriceExtraction {
  let cleaned = source;
  const notes: string[] = [];
  let minPrice: number | undefined;
  let maxPrice: number | undefined;

  const maxMatch = MAX_PRICE_RE.exec(cleaned);
  if (maxMatch) {
    const value = parseAmount(maxMatch[1], maxMatch[2]);
    if (value !== null) {
      maxPrice = value;
      cleaned = cleaned.replace(maxMatch[0], " ");
    }
  }

  const minMatch = MIN_PRICE_RE.exec(cleaned);
  if (minMatch) {
    const value = parseAmount(minMatch[1], minMatch[2]);
    if (value !== null) {
      minPrice = value;
      cleaned = cleaned.replace(minMatch[0], " ");
    }
  }

  if (maxPrice === undefined) {
    const bareMatch = BARE_PRICE_RE.exec(cleaned);
    if (bareMatch) {
      const value = parseAmount(bareMatch[1], bareMatch[2]);
      if (value !== null) {
        maxPrice = value;
        cleaned = cleaned.replace(bareMatch[0], " ");
      }
    }
  }

  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    [minPrice, maxPrice] = [maxPrice, minPrice];
  }

  if (minPrice !== undefined && maxPrice !== undefined) {
    notes.push(`Учитываем цену от ${formatRub(minPrice)} до ${formatRub(maxPrice)}`);
  } else if (maxPrice !== undefined) {
    notes.push(`Учитываем цену до ${formatRub(maxPrice)}`);
  } else if (minPrice !== undefined) {
    notes.push(`Учитываем цену от ${formatRub(minPrice)}`);
  }

  return { minPrice, maxPrice, cleaned, notes };
}

function extractCondition(source: string): { condition?: Condition; cleaned: string; notes: string[] } {
  const notes: string[] = [];
  let cleaned = source;
  let condition: Condition | undefined;

  const patterns: Array<{ condition: Condition; regex: RegExp }> = [
    { condition: "like_new", regex: /как\s+нов\w*/gi },
    { condition: "for_parts", regex: /на\s+запчаст\w*|не\s+работает/gi },
    { condition: "used", regex: /(?:^|\s)(?:б\s*\/?\s*у|бу|подержан\w*)(?=\s|$)/gi },
    { condition: "new", regex: /(?:^|\s)нов(?:ый|ая|ое|ые)(?=\s|$)/gi },
  ];

  for (const { condition: candidate, regex } of patterns) {
    if (regex.test(cleaned)) {
      condition = candidate;
      cleaned = cleaned.replace(regex, " ");
      notes.push(`Состояние: ${CONDITIONS[candidate].short.toLowerCase()}`);
      break;
    }
    regex.lastIndex = 0;
  }

  return { condition, cleaned, notes };
}

function detectCity(tokens: string[]): string | undefined {
  for (const { city, stems } of CITY_STEMS) {
    const found = tokens.some((token) => {
      const tokenStem = stem(token);
      return stems.some((cityStem) => tokenStem.startsWith(cityStem) || cityStem.startsWith(tokenStem));
    });
    if (found) return city;
  }
  return undefined;
}

function isCityToken(token: string): boolean {
  const tokenStem = stem(token);
  return CITY_STEMS.some(({ stems }) =>
    stems.some((cityStem) => tokenStem.startsWith(cityStem) || cityStem.startsWith(tokenStem)),
  );
}

function pickCategory(text: string): ListingCategory | undefined {
  const scores = detectCategories(text);
  let best: { category: string; score: number } | undefined;
  for (const [category, score] of Object.entries(scores)) {
    if (!best || score > best.score) best = { category, score };
  }
  if (!best || !(best.category in CATEGORIES)) return undefined;
  return best.category as ListingCategory;
}

function buildKeywords(cleaned: string): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const token of tokenize(cleaned)) {
    if (!token) continue;
    if (STOP_WORDS.has(token)) continue;
    if (isCityToken(token)) continue;
    if (isGenericCategoryToken(token)) continue;
    if (token.length < 2 && !/^\d$/.test(token)) continue;
    const key = stem(token);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(token);
  }
  return result;
}

/**
 * Разбирает естественно-языковой запрос в ключевые слова и структурированные ограничения.
 * Функция детерминированная и не зависит от текущего времени.
 */
export function parseQuery(raw: string): ParsedQuery {
  const query = (raw ?? "").trim().slice(0, 200);
  const source = query.toLowerCase().replace(/ё/g, "е").replace(/\u00a0/g, " ");

  const price = extractPrices(source);
  const condition = extractCondition(price.cleaned);
  const tokens = tokenize(condition.cleaned);
  const city = detectCity(tokens);
  const category = pickCategory(condition.cleaned);

  const notes = [...price.notes];
  if (city) notes.push(`Город: ${city}`);
  if (condition.condition) notes.push(...condition.notes);
  if (category) notes.push(`Категория: ${CATEGORIES[category].label}`);

  for (const { token, note } of SYNONYM_NOTES) {
    if (tokens.some((candidate) => stem(candidate) === stem(token))) notes.push(note);
  }

  return {
    raw: query,
    keywords: buildKeywords(condition.cleaned),
    minPrice: price.minPrice,
    maxPrice: price.maxPrice,
    category,
    condition: condition.condition,
    city,
    notes: [...new Set(notes)],
  };
}
