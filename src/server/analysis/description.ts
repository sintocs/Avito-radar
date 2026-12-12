import type { DescriptionQualityAnalysis, Listing, ListingCategory } from "../../lib/types";
import { stemTokenize, textSimilarity, tokenize } from "./text";

export const REQUIRED_SPECS: Record<ListingCategory, string[]> = {
  smartphones: ["память", "состояние", "аккумулятор"],
  laptops: ["память", "процессор", "накопитель"],
  gaming: ["состояние", "комплектация"],
  audio: ["состояние", "комплектация"],
  tablets: ["память", "состояние"],
  appliances: ["состояние", "комплектация"],
  bikes: ["рама", "состояние"],
  watches: ["состояние", "комплектация"],
  photo: ["состояние", "пробег"],
  other: ["состояние"],
};

const SPEC_ALIASES: Record<string, string[]> = {
  память: ["память", "озу", "ram"],
  состояние: ["состояние"],
  аккумулятор: ["аккумулятор", "батарея", "акб"],
  накопитель: ["накопитель", "ssd", "диск", "storage"],
  процессор: ["процессор", "cpu", "чип"],
  комплектация: ["комплектация", "комплект"],
  рама: ["рама", "ростовка"],
  пробег: ["пробег", "затвор", "shutter"],
};

interface SuspiciousPattern {
  code: string;
  label: string;
  regex: RegExp;
}

const SUSPICIOUS_PATTERNS: SuspiciousPattern[] = [
  { code: "prepayment", label: "предоплата", regex: /предоплат/i },
  { code: "card_transfer", label: "перевод на карту", regex: /на\s+карту|перевод\w*\s+на\s+карт/i },
  { code: "courier", label: "курьер", regex: /курьер/i },
  { code: "today_only", label: "«только сегодня» / срочность", regex: /только\s+сегодня|срочно/i },
  { code: "no_meeting", label: "без встречи или осмотра", regex: /без\s+встреч|без\s+осмотр/i },
  { code: "messenger", label: "мессенджер вместо сделки", regex: /whatsapp|ватсап|телеграм|telegram/i },
  { code: "photo_on_request", label: "фото по запросу", regex: /фото\s+по\s+запросу|скину\s+фото/i },
];

export interface SuspiciousPhrase {
  code: string;
  label: string;
}

/** Находит подозрительные формулировки в описании. */
export function findSuspiciousPhrases(listing: Listing): SuspiciousPhrase[] {
  const text = `${listing.title}\n${listing.description}`;
  return SUSPICIOUS_PATTERNS.filter((pattern) => pattern.regex.test(text)).map(({ code, label }) => ({
    code,
    label,
  }));
}

function hasSpecification(spec: string, textTokens: Set<string>): boolean {
  const aliases = SPEC_ALIASES[spec] ?? [spec];
  return aliases.some((alias) => {
    const stems = stemTokenize(alias);
    return stems.every((token) => textTokens.has(token));
  });
}

function findBestDuplicate(
  listing: Listing,
  allListings: Listing[],
): { listing: Listing; similarity: number } | null {
  const ownTokens = tokenize(listing.description);
  if (ownTokens.length < 15) return null;
  const ownDate = new Date(listing.publishedAt).getTime();

  let best: { listing: Listing; similarity: number } | null = null;

  for (const other of allListings) {
    if (other.id === listing.id) continue;
    const otherTokens = tokenize(other.description);
    if (otherTokens.length < 15) continue;

    // Флаг копирования ставим только более новому объявлению, чтобы не наказывать оригинал.
    const otherDate = new Date(other.publishedAt).getTime();
    const isNewer = ownDate > otherDate || (ownDate === otherDate && listing.id > other.id);
    if (!isNewer) continue;

    const similarity = textSimilarity(listing.description, other.description, 3);
    if (!best || similarity > best.similarity) best = { listing: other, similarity };
  }

  return best && best.similarity >= 0.5 ? best : null;
}

function formatList(items: string[]): string {
  return items.join(", ");
}

/**
 * Оценивает полноту описания, наличие обязательных характеристик,
 * подозрительные формулировки и копирование текста у других объявлений.
 */
export function analyzeDescription(listing: Listing, allListings: Listing[] = []): DescriptionQualityAnalysis {
  const descriptionTokens = tokenize(listing.description);
  const wordCount = descriptionTokens.length;

  const textTokens = new Set(
    stemTokenize(
      [
        listing.description,
        ...listing.characteristics.map((characteristic) => `${characteristic.label} ${characteristic.value}`),
      ].join(" "),
    ),
  );

  const requiredSpecs = REQUIRED_SPECS[listing.category] ?? REQUIRED_SPECS.other;
  const missingSpecs = requiredSpecs.filter((spec) => !hasSpecification(spec, textTokens));
  const hasSpecifications = missingSpecs.length === 0;

  const suspicious = findSuspiciousPhrases(listing);
  const duplicate = findBestDuplicate(listing, allListings);

  let score = 20;
  score += Math.min(35, wordCount);
  if (hasSpecifications) score += 25;
  else score -= missingSpecs.length * 5;

  if (suspicious.length === 0) score += 15;
  else score -= Math.min(30, suspicious.length * 10);

  let similarityPercent = 0;
  if (duplicate) {
    similarityPercent = Math.round(duplicate.similarity * 100);
    if (similarityPercent >= 80) score -= 45;
    else if (similarityPercent >= 65) score -= 25;
    else score -= 10;
  }

  score = Math.max(0, Math.min(100, score));

  const explanationParts: string[] = [];
  if (wordCount < 15) explanationParts.push("Описание слишком короткое.");
  else explanationParts.push(`Описание из ${wordCount} слов.`);

  if (!hasSpecifications) explanationParts.push(`Не хватает характеристик: ${formatList(missingSpecs)}.`);
  else explanationParts.push("Обязательные характеристики указаны.");

  if (duplicate) {
    explanationParts.push(`Текст совпадает с «${duplicate.listing.title}» на ${similarityPercent}%.`);
  }

  if (suspicious.length > 0) {
    explanationParts.push(`Подозрительные формулировки: ${formatList(suspicious.map((phrase) => phrase.label))}.`);
  }

  return {
    score,
    wordCount,
    hasSpecifications,
    missingSpecs,
    duplicateOf: duplicate
      ? {
          listingId: duplicate.listing.id,
          title: duplicate.listing.title,
          similarityPercent,
        }
      : undefined,
    suspiciousPhrases: suspicious.map((phrase) => phrase.label),
    explanation: explanationParts.join(" "),
  };
}
