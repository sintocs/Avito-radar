import type { Listing, ParsedQuery, RelevanceAnalysis } from "../../lib/types";
import { findTokenMatch, tokenVariants } from "./synonyms";
import { stemTokenize } from "./text";

/** Модификаторы модели, которые обязаны быть в заголовке/характеристиках. */
const STRICT_ALPHA_MODIFIERS = new Set([
  "pro",
  "max",
  "mini",
  "plus",
  "ultra",
  "slim",
  "detect",
  "oled",
  "air",
]);

export interface RelevanceEvaluation {
  analysis: RelevanceAnalysis;
  /** Числовые/модельные токены, которых нет в заголовке или характеристиках. */
  strictMissing: string[];
  /** Хотя бы один буквенный токен запроса найден в заголовке. */
  alphaTitleMatch: boolean;
  /** В запросе были буквенные токены (бренд/модель). */
  hasAlphaKeywords: boolean;
}

const WEIGHT_TITLE = 1;
const WEIGHT_CHARACTERISTICS = 0.9;
const WEIGHT_DESCRIPTION = 0.55;

function isStrictAlphaModifier(token: string): boolean {
  return tokenVariants(token).some((variant) => STRICT_ALPHA_MODIFIERS.has(variant));
}

function isStrictToken(token: string): boolean {
  // Модельные номера, объёмы и обязательные alpha-модификаторы (Pro, Max, Slim…)
  // должны быть в заголовке или характеристиках.
  return /\d/.test(token) || isStrictAlphaModifier(token);
}

function isAlphaToken(token: string): boolean {
  return /[a-zа-я]/i.test(token);
}

/**
 * Оценивает, насколько объявление соответствует ключевым словам запроса.
 * Учитывает заголовок, характеристики и описание с разными весами.
 */
export function evaluateRelevance(listing: Listing, parsed: ParsedQuery): RelevanceEvaluation {
  const keywords = parsed.keywords;

  if (keywords.length === 0) {
    const analysis: RelevanceAnalysis = {
      score: 70,
      matchedTerms: [],
      missingTerms: [],
      titleMatch: true,
      explanation: "Ключевые слова не заданы — объявление оценивается без проверки релевантности.",
    };
    return { analysis, strictMissing: [], alphaTitleMatch: true, hasAlphaKeywords: false };
  }

  const titleTokens = stemTokenize(listing.title);
  const characteristicTokens = stemTokenize(
    listing.characteristics.map((characteristic) => `${characteristic.label} ${characteristic.value}`).join(" "),
  );
  const descriptionTokens = stemTokenize(listing.description);

  const matchedTerms: string[] = [];
  const missingTerms: string[] = [];
  const strictMissing: string[] = [];
  let titleMatches = 0;
  let weightSum = 0;

  for (const keyword of keywords) {
    const inTitle = findTokenMatch(keyword, titleTokens);
    const inCharacteristics = findTokenMatch(keyword, characteristicTokens);
    const inDescription = findTokenMatch(keyword, descriptionTokens);

    if (inTitle) {
      titleMatches += 1;
      weightSum += WEIGHT_TITLE;
    } else if (inCharacteristics) {
      weightSum += WEIGHT_CHARACTERISTICS;
    } else if (inDescription) {
      weightSum += WEIGHT_DESCRIPTION;
    }

    if (inTitle || inCharacteristics || inDescription) {
      matchedTerms.push(keyword);
    } else {
      missingTerms.push(keyword);
    }

    if (isStrictToken(keyword) && !inTitle && !inCharacteristics) {
      strictMissing.push(keyword);
    }
  }

  let score = Math.round((weightSum / keywords.length) * 100);
  score = Math.max(0, Math.min(100, score - strictMissing.length * 10));

  const titleMatch = titleMatches === keywords.length;
  const alphaKeywords = keywords.filter(isAlphaToken);
  const hasAlphaKeywords = alphaKeywords.length > 0;
  const alphaTitleMatch = alphaKeywords.some((keyword) => findTokenMatch(keyword, titleTokens));

  let explanation: string;
  if (missingTerms.length === 0 && titleMatch) {
    explanation = `Заголовок содержит все ключевые слова: ${keywords.join(", ")}.`;
  } else if (missingTerms.length === 0) {
    explanation = `Все ключевые слова найдены, но в заголовке совпало ${titleMatches} из ${keywords.length}.`;
  } else {
    explanation = `Совпало ${matchedTerms.length} из ${keywords.length} ключевых слов. Не найдено: ${missingTerms.join(", ")}.`;
  }

  return {
    analysis: {
      score,
      matchedTerms,
      missingTerms,
      titleMatch,
      explanation,
    },
    strictMissing,
    alphaTitleMatch,
    hasAlphaKeywords,
  };
}

export function analyzeRelevance(listing: Listing, parsed: ParsedQuery): RelevanceAnalysis {
  return evaluateRelevance(listing, parsed).analysis;
}

/**
 * Жёсткий фильтр релевантности: отсекает объявления, где не совпала модель/номер
 * или заголовок вообще не содержит бренд из запроса.
 */
export function passesRelevanceFilter(evaluation: RelevanceEvaluation, parsed: ParsedQuery): boolean {
  if (parsed.keywords.length === 0) return true;
  if (evaluation.strictMissing.length > 0) return false;
  if (evaluation.analysis.score < 30) return false;
  if (evaluation.hasAlphaKeywords && !evaluation.alphaTitleMatch) return false;
  return true;
}
