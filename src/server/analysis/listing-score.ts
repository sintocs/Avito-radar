import { SCORE_LEVEL_META, TRUST_WEIGHTS } from "../../lib/constants";
import type {
  Listing,
  ListingAnalysis,
  ListingWarning,
  ParsedQuery,
  RiskSeverity,
  ScoreBreakdownItem,
  ScoreComponentKey,
  ScoreLevel,
  Seller,
  SellerAnalysis,
} from "../../lib/types";
import { clamp, pluralize } from "../../lib/utils";
import { analyzeDescription } from "./description";
import { analyzePhotos } from "./photos";
import { analyzePrice } from "./price";
import { analyzeRelevance } from "./relevance";

const DAY_MS = 86_400_000;

const COMPONENT_LABELS: Record<ScoreComponentKey, string> = {
  relevance: "Релевантность запросу",
  price: "Цена",
  seller: "Продавец",
  description: "Описание",
  freshness: "Свежесть",
  photos: "Фотографии",
};

export interface ListingScoreInput {
  listing: Listing;
  seller: Seller;
  sellerAnalysis: SellerAnalysis;
  parsed: ParsedQuery;
  allListings: Listing[];
  now?: Date;
  comparablePrices?: number[];
}

function freshnessScore(days: number): number {
  if (days <= 0) return 100;
  if (days === 1) return 96;
  if (days <= 3) return 90;
  if (days <= 7) return 80;
  if (days <= 14) return 65;
  if (days <= 30) return 50;
  if (days <= 60) return 35;
  return 20;
}

function scoreLevel(score: number): ScoreLevel {
  if (score >= 85) return "excellent";
  if (score >= 70) return "good";
  if (score >= 50) return "fair";
  return "risky";
}

function warning(
  code: string,
  severity: RiskSeverity,
  title: string,
  description: string,
): ListingWarning {
  return { code, severity, title, description };
}

function severityRank(severity: RiskSeverity): number {
  return severity === "high" ? 0 : severity === "medium" ? 1 : severity === "low" ? 2 : 3;
}

/**
 * Итоговая оценка объявления: ровно 6 компонентов с весами TRUST_WEIGHTS.
 */
export function analyzeListing(input: ListingScoreInput): ListingAnalysis {
  const { listing, seller, sellerAnalysis, parsed, allListings } = input;
  const now = input.now ?? new Date();

  const relevance = analyzeRelevance(listing, parsed);
  const price = analyzePrice(listing, { comparablePrices: input.comparablePrices });
  const descriptionQuality = analyzeDescription(listing, allListings);
  const photos = analyzePhotos(listing);

  const publishedMs = new Date(listing.publishedAt).getTime();
  const ageDays = Number.isFinite(publishedMs) ? Math.max(0, Math.floor((now.getTime() - publishedMs) / DAY_MS)) : 0;
  const freshness = freshnessScore(ageDays);

  const sellerScore = Math.round(
    clamp(sellerAnalysis.trustScore * 0.65 + (100 - sellerAnalysis.fraud.riskScore) * 0.35, 0, 100),
  );

  const scores: Record<ScoreComponentKey, number> = {
    relevance: relevance.score,
    price: price.score,
    seller: sellerScore,
    description: descriptionQuality.score,
    freshness,
    photos: photos.score,
  };

  const componentPositives: Record<ScoreComponentKey, string[]> = {
    relevance:
      relevance.matchedTerms.length > 0
        ? [`Совпало ключевых слов: ${relevance.matchedTerms.length}`]
        : ["Ключевые слова не заданы"],
    price:
      price.level === "below"
        ? [`Цена ниже рынка на ${Math.abs(price.deltaPercent).toFixed(0)}%`]
        : price.level === "at"
          ? ["Цена близка к рыночной"]
          : [],
    seller: [sellerAnalysis.label, `Индекс доверия ${sellerAnalysis.trustScore}/100`],
    description: descriptionQuality.hasSpecifications ? ["Обязательные характеристики указаны"] : [],
    freshness: ageDays <= 3 ? ["Объявление свежее"] : ageDays <= 14 ? ["Опубликовано недавно"] : [],
    photos: photos.count > 0 && !photos.mismatch ? [`Фотографий: ${photos.count}`] : [],
  };

  const componentNegatives: Record<ScoreComponentKey, string[]> = {
    relevance: relevance.missingTerms.length > 0 ? [`Не найдено: ${relevance.missingTerms.join(", ")}`] : [],
    price: price.level === "above" ? [`Цена выше рынка на ${price.deltaPercent.toFixed(0)}%`] : [],
    seller:
      sellerAnalysis.fraud.riskScore >= 30
        ? ["Есть признаки накрутки отзывов"]
        : seller.rating < 4.2
          ? ["Невысокий рейтинг продавца"]
          : [],
    description: [
      ...(descriptionQuality.missingSpecs.length > 0
        ? [`Не хватает: ${descriptionQuality.missingSpecs.join(", ")}`]
        : []),
      ...(descriptionQuality.duplicateOf ? ["Описание совпадает с другим объявлением"] : []),
      ...(descriptionQuality.suspiciousPhrases ?? []).map((phrase) => `Подозрительно: ${phrase}`),
    ],
    freshness: ageDays > 30 ? [`Опубликовано ${ageDays} дн. назад`] : [],
    photos: [...(photos.mismatch ? ["Метки фото не соответствуют товару"] : []), ...(photos.count === 0 ? ["Фотографий нет"] : [])],
  };

  const componentExplanations: Record<ScoreComponentKey, string> = {
    relevance: relevance.explanation,
    price: price.explanation,
    seller: `${sellerAnalysis.label}, индекс доверия ${sellerAnalysis.trustScore}/100.`,
    description: descriptionQuality.explanation,
    freshness:
      ageDays <= 3
        ? "Объявление опубликовано недавно."
        : `Объявление опубликовано ${ageDays} ${pluralize(ageDays, ["день", "дня", "дней"])} назад.`,
    photos: photos.explanation,
  };

  const keys: ScoreComponentKey[] = ["relevance", "price", "seller", "description", "freshness", "photos"];
  const breakdown: ScoreBreakdownItem[] = keys.map((key) => {
    const weightPct = TRUST_WEIGHTS[key];
    const score = Math.round(scores[key]);
    return {
      key,
      label: COMPONENT_LABELS[key],
      weightPct,
      score,
      weightedScore: Math.round(((score * weightPct) / 100) * 10) / 10,
      explanation: componentExplanations[key],
      positives: componentPositives[key],
      negatives: componentNegatives[key],
    };
  });

  const weightedSum = breakdown.reduce((sum, item) => sum + item.weightedScore, 0);
  const overallScore = Math.round(weightedSum);
  const level = scoreLevel(overallScore);

  const warnings: ListingWarning[] = [];

  if (parsed.keywords.length > 0 && relevance.score < 50) {
    warnings.push(
      warning(
        "low_relevance",
        "medium",
        "Слабое совпадение с запросом",
        relevance.explanation,
      ),
    );
  }

  if (price.level === "below" && price.deltaPercent <= -35) {
    warnings.push(
      warning(
        "price_too_low",
        "high",
        "Цена значительно ниже рынка",
        `${price.explanation} Слишком низкая цена — частый признак проблемного объявления.`,
      ),
    );
  } else if (price.level === "above" && price.deltaPercent >= 40) {
    warnings.push(
      warning("price_above_market", "low", "Цена выше рынка", price.explanation),
    );
  }

  const suspicious = descriptionQuality.suspiciousPhrases ?? [];
  if (suspicious.length > 0) {
    warnings.push(
      warning(
        "suspicious_phrases",
        suspicious.length >= 2 ? "high" : "medium",
        "Подозрительные формулировки",
        `В описании есть признаки рискованной сделки: ${suspicious.join(", ")}.`,
      ),
    );
  }

  if (descriptionQuality.duplicateOf) {
    const similarity = descriptionQuality.duplicateOf.similarityPercent;
    warnings.push(
      warning(
        "duplicate_description",
        similarity >= 80 ? "high" : "medium",
        "Описание скопировано",
        `Текст совпадает с «${descriptionQuality.duplicateOf.title}» на ${similarity}%.`,
      ),
    );
  }

  if (!descriptionQuality.hasSpecifications) {
    warnings.push(
      warning(
        "missing_specs",
        "medium",
        "Не хватает характеристик",
        `Не указаны важные параметры: ${descriptionQuality.missingSpecs.join(", ")}.`,
      ),
    );
  }

  if (descriptionQuality.wordCount < 15) {
    warnings.push(
      warning("short_description", "low", "Слишком короткое описание", "Описание не позволяет оценить состояние товара."),
    );
  }

  if (photos.count === 0) {
    warnings.push(
      warning("no_photos", "medium", "Нет фотографий", "Без фото невозможно проверить состояние и комплектацию."),
    );
  }

  if (photos.mismatch) {
    warnings.push(
      warning(
        "photo_mismatch",
        "high",
        "Фото не соответствует товару",
        "Метки содержимого фотографий указывают на другую категорию товара.",
      ),
    );
  }

  if (sellerAnalysis.fraud.level === "high") {
    warnings.push(
      warning(
        "seller_fraud_high",
        "high",
        "Высокий риск накрутки отзывов",
        sellerAnalysis.fraud.disclaimer,
      ),
    );
  } else if (sellerAnalysis.fraud.level === "medium") {
    warnings.push(
      warning(
        "seller_fraud_medium",
        "medium",
        "Признаки накрутки отзывов",
        "В отзывах продавца есть отдельные шаблонные сигналы — проверьте профиль внимательнее.",
      ),
    );
  }

  if (seller.rating < 4.1) {
    warnings.push(
      warning(
        "low_seller_rating",
        "medium",
        "Низкий рейтинг продавца",
        `Рейтинг продавца ${seller.rating.toFixed(1)} из 5 — ниже среднего.`,
      ),
    );
  }

  if (ageDays > 60) {
    warnings.push(
      warning("stale_listing", "info", "Давно опубликовано", `Объявление опубликовано ${ageDays} дн. назад.`),
    );
  }

  warnings.sort((a, b) => severityRank(a.severity) - severityRank(b.severity));

  const explanation: string[] = [];
  if (parsed.keywords.length > 0 && relevance.score >= 70) explanation.push("Подходит по характеристикам");
  if (price.level === "below") explanation.push(`Цена ниже средней на ${Math.abs(price.deltaPercent).toFixed(0)}%`);
  else if (price.level === "at") explanation.push("Цена соответствует рынку");
  else if (price.level === "above") explanation.push(`Цена выше средней на ${price.deltaPercent.toFixed(0)}%`);
  if (seller.rating >= 4.7 && sellerAnalysis.fraud.riskScore < 30) explanation.push("У продавца высокий рейтинг");
  if (sellerAnalysis.fraud.riskScore >= 30) explanation.push("Есть признаки шаблонных отзывов");
  if (ageDays <= 3) explanation.push("Свежее объявление");
  if (descriptionQuality.score >= 80) explanation.push("Подробное описание");
  if (photos.count > 0 && !photos.mismatch) explanation.push("Фотографии соответствуют товару");
  if (descriptionQuality.missingSpecs.length > 0) {
    explanation.push(`Не хватает характеристик: ${descriptionQuality.missingSpecs.join(", ")}`);
  }
  if (photos.count === 0) explanation.push("Нет фотографий");

  const meta = SCORE_LEVEL_META[level];
  const warningLabel =
    warnings.length === 0
      ? "Предупреждений нет."
      : `${warnings.length} ${pluralize(warnings.length, ["предупреждение", "предупреждения", "предупреждений"])}.`;
  const summaryByLevel: Record<ScoreLevel, string> = {
    excellent: "Выглядит надёжно: ключевые сигналы объявления и продавца в порядке.",
    good: "В целом хороший вариант, но перед сделкой проверьте детали.",
    fair: "Есть вопросы, которые стоит проверить перед сделкой.",
    risky: "Много тревожных сигналов — будьте особенно осторожны.",
  };

  return {
    overallScore,
    level,
    label: meta.label,
    summary: `${summaryByLevel[level]} ${warningLabel}`,
    breakdown,
    explanation,
    warnings,
    relevance,
    price,
    descriptionQuality,
    photos,
  };
}
