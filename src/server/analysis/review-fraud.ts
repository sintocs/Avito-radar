import { FRAUD_LEVEL_META, REVIEW_METHOD_VERSION } from "../../lib/constants";
import type {
  FraudFactor,
  FraudLevel,
  ReviewFraudAnalysis,
  ReviewStats,
  Seller,
  SellerReview,
} from "../../lib/types";
import { buildShingles, jaccardSimilarity, normalizeText, stemTokenize } from "./text";

const DAY_MS = 86_400_000;
const DISCLAIMER =
  "Оценка вероятностная: она указывает на признаки накрутки, но не доказывает недобросовестность продавца.";

const TEMPLATE_PHRASE_PATTERNS = [
  /отличн\w*\s+продавец/,
  /всё\s+быстро|все\s+быстро/,
  /быстро\s+и\s+качественно/,
  /рекомендую/,
  /как\s+в\s+описании/,
  /приятно\s+иметь\s+дело/,
  /всё\s+понравилось|все\s+понравилось/,
];

const NEGATIVE_MARKERS = [
  "не рекомендую",
  "не советую",
  "обман",
  "брак",
  "не работает",
  "ужас",
  "разочарован",
  "испорчен",
  "плохо",
  "неприятно",
];

const POSITIVE_MARKERS = ["отличн", "рекомендую", "супер", "идеальн", "доволен", "хорош"];

export interface ReviewFraudOptions {
  seller?: Seller;
  /** Инъекция текущего времени для детерминированных тестов. */
  now?: Date;
}

interface DuplicateCluster {
  indices: number[];
}

function percent(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 100);
}

function countTemplatePhrases(text: string): number {
  const normalized = normalizeText(text);
  return TEMPLATE_PHRASE_PATTERNS.filter((pattern) => pattern.test(normalized)).length;
}

function clusterReviews(reviews: SellerReview[]): DuplicateCluster[] {
  const clusters: Array<DuplicateCluster & { representative: Set<string> }> = [];

  reviews.forEach((review, index) => {
    const tokens = stemTokenize(review.text);
    const shingleSize = tokens.length >= 8 ? 3 : 2;
    const shingles = buildShingles(tokens, shingleSize);
    const normalized = normalizeText(review.text);

    for (const cluster of clusters) {
      const representativeText = normalizeText(reviews[cluster.indices[0]].text);
      if (representativeText === normalized) {
        cluster.indices.push(index);
        return;
      }
      if (jaccardSimilarity(shingles, cluster.representative) >= 0.6) {
        cluster.indices.push(index);
        return;
      }
    }

    clusters.push({ indices: [index], representative: shingles });
  });

  return clusters.map((cluster) => ({ indices: cluster.indices }));
}

function longestBurstWithinDays(dates: number[], windowDays: number): number {
  if (dates.length === 0) return 0;
  const windowMs = windowDays * DAY_MS;
  let best = 0;
  let start = 0;
  for (let end = 0; end < dates.length; end += 1) {
    while (dates[end] - dates[start] > windowMs) start += 1;
    best = Math.max(best, end - start + 1);
  }
  return best;
}

function countContradictions(reviews: SellerReview[]): number {
  let contradictions = 0;
  for (const review of reviews) {
    const text = normalizeText(review.text);
    if (review.rating >= 4 && NEGATIVE_MARKERS.some((marker) => text.includes(marker))) {
      contradictions += 1;
    } else if (review.rating <= 2 && POSITIVE_MARKERS.some((marker) => text.includes(marker))) {
      contradictions += 1;
    }
  }
  return contradictions;
}

/** Одинаковые интервалы между отзывами: 0 — сигнала нет, 5/10 — сила сигнала. */
function uniformIntervalImpact(dates: number[]): number {
  if (dates.length < 8) return 0;
  const gaps: number[] = [];
  for (let index = 1; index < dates.length; index += 1) {
    const gapDays = Math.round((dates[index] - dates[index - 1]) / DAY_MS);
    if (gapDays > 0) gaps.push(gapDays);
  }
  if (gaps.length < 6) return 0;
  const counts = new Map<number, number>();
  for (const gap of gaps) counts.set(gap, (counts.get(gap) ?? 0) + 1);
  const modeCount = Math.max(...counts.values());
  const ratio = modeCount / gaps.length;
  if (ratio >= 0.6 && modeCount >= 5) return 10;
  if (ratio >= 0.45 && modeCount >= 4) return 5;
  return 0;
}

function severityFor(impact: number): "low" | "medium" | "high" {
  if (impact >= 12) return "high";
  if (impact >= 6) return "medium";
  return "low";
}

function buildFactor(
  code: string,
  label: string,
  impact: number,
  description: string,
  evidence: string,
): FraudFactor {
  return { code, label, severity: severityFor(impact), impact, description, evidence };
}

/**
 * Вероятностная оценка риска накрутки отзывов (0–100).
 * Это не обвинение: каждый сигнал имеет прозрачный вклад и объяснение.
 */
export function analyzeReviewFraud(reviews: SellerReview[], options: ReviewFraudOptions = {}): ReviewFraudAnalysis {
  const now = options.now ?? new Date();
  const nowMs = now.getTime();
  const total = reviews.length;

  const positive = reviews.filter((review) => review.rating >= 4).length;
  const neutral = reviews.filter((review) => review.rating === 3).length;
  const negative = reviews.filter((review) => review.rating <= 2).length;
  const averageRating =
    total > 0 ? Math.round((reviews.reduce((sum, review) => sum + review.rating, 0) / total) * 10) / 10 : 0;

  const timestamps = reviews
    .map((review) => new Date(review.publishedAt).getTime())
    .filter((value) => Number.isFinite(value))
    .sort((a, b) => a - b);

  const reviewsLast30Days = timestamps.filter((timestamp) => nowMs - timestamp <= 30 * DAY_MS).length;
  const longestBurst7Days = longestBurstWithinDays(timestamps, 7);

  const clusters = total > 0 ? clusterReviews(reviews) : [];
  const duplicateClusters = clusters.filter((cluster) => cluster.indices.length >= 2);
  const duplicateGroups = duplicateClusters.length;
  const duplicateMembers = duplicateClusters.reduce((sum, cluster) => sum + cluster.indices.length, 0);
  const duplicateShare = percent(duplicateMembers, total);
  const templatePhraseMembers = reviews.filter((review) => countTemplatePhrases(review.text) >= 2).length;
  const templatePhraseShare = percent(templatePhraseMembers, total);
  const templateSharePercent = Math.max(duplicateShare, templatePhraseShare);

  const zeroActivityAuthors = reviews.filter(
    (review) => typeof review.authorReviewsCount === "number" && review.authorReviewsCount <= 1,
  ).length;
  const newAccounts = reviews.filter(
    (review) => typeof review.authorAccountAgeDays === "number" && review.authorAccountAgeDays < 30,
  ).length;

  const contradictions = countContradictions(reviews);
  const uniformIntervals = uniformIntervalImpact(timestamps);

  const fiveStars = reviews.filter((review) => review.rating === 5).length;
  const lowStars = reviews.filter((review) => review.rating <= 2).length;
  const middleStars = reviews.filter((review) => review.rating === 3 || review.rating === 4).length;
  const fiveShare = percent(fiveStars, total);
  const allFive = total > 0 && fiveStars === total;
  const bimodal = total >= 15 && fiveShare >= 55 && percent(lowStars, total) >= 20 && percent(middleStars, total) <= 20;
  const noNegative = total > 0 && negative === 0 && neutral === 0;

  const factors: FraudFactor[] = [];

  if (templateSharePercent >= 60) {
    factors.push(
      buildFactor(
        "duplicate_texts",
        "Однотипные и повторяющиеся тексты",
        duplicateGroups >= 3 ? 22 : 18,
        "Большая часть отзывов совпадает по формулировкам — похоже на шаблонные заготовки.",
        `${duplicateGroups} групп похожих отзывов, ${templateSharePercent}% выборки.`,
      ),
    );
  } else if (templateSharePercent >= 35) {
    factors.push(
      buildFactor(
        "duplicate_texts",
        "Похожие тексты отзывов",
        14,
        "Заметная доля отзывов повторяет одни и те же фразы.",
        `${duplicateGroups} групп, ${templateSharePercent}% выборки.`,
      ),
    );
  } else if (templateSharePercent >= 20) {
    factors.push(
      buildFactor(
        "duplicate_texts",
        "Небольшая доля шаблонов",
        8,
        "Часть отзывов выглядит шаблонно, но основная масса текстов различается.",
        `${duplicateGroups} групп, ${templateSharePercent}% выборки.`,
      ),
    );
  }

  const burstShare = percent(longestBurst7Days, total);
  if (longestBurst7Days >= 8 && burstShare >= 30) {
    factors.push(
      buildFactor(
        "review_burst",
        "Всплеск отзывов за неделю",
        16,
        "За короткий период появилось несоразмерно много отзывов.",
        `${longestBurst7Days} отзывов за 7 дней (${burstShare}% выборки).`,
      ),
    );
  } else if (longestBurst7Days >= 5 && burstShare >= 20) {
    factors.push(
      buildFactor(
        "review_burst",
        "Небольшой всплеск отзывов",
        10,
        "В течение недели отзывов больше, чем обычно для этого профиля.",
        `${longestBurst7Days} отзывов за 7 дней (${burstShare}% выборки).`,
      ),
    );
  } else if (longestBurst7Days >= 4) {
    factors.push(
      buildFactor(
        "review_burst",
        "Локальное скопление отзывов",
        4,
        "Несколько отзывов появились почти одновременно.",
        `${longestBurst7Days} отзывов за 7 дней.`,
      ),
    );
  }

  const lowActivityShare = percent(zeroActivityAuthors, total);
  if (lowActivityShare >= 60) {
    factors.push(
      buildFactor(
        "low_activity_authors",
        "Авторы без истории отзывов",
        14,
        "Большинство авторов почти не оставляли отзывов другим продавцам.",
        `${zeroActivityAuthors} из ${total} авторов имеют 0–1 отзыв.`,
      ),
    );
  } else if (lowActivityShare >= 40) {
    factors.push(
      buildFactor(
        "low_activity_authors",
        "Много авторов с малой активностью",
        9,
        "Заметная часть авторов — новые или почти неактивные аккаунты.",
        `${zeroActivityAuthors} из ${total} авторов имеют 0–1 отзыв.`,
      ),
    );
  } else if (lowActivityShare >= 25) {
    factors.push(
      buildFactor(
        "low_activity_authors",
        "Часть авторов без истории",
        4,
        "Среди авторов есть аккаунты без заметной истории отзывов.",
        `${zeroActivityAuthors} из ${total} авторов имеют 0–1 отзыв.`,
      ),
    );
  }

  const newAccountShare = percent(newAccounts, total);
  if (newAccountShare >= 50) {
    factors.push(
      buildFactor(
        "new_accounts",
        "Свежие аккаунты авторов",
        10,
        "Большая часть отзывов оставлена аккаунтами младше месяца.",
        `${newAccounts} из ${total} авторов зарегистрированы менее 30 дней назад.`,
      ),
    );
  } else if (newAccountShare >= 30) {
    factors.push(
      buildFactor(
        "new_accounts",
        "Заметная доля новых аккаунтов",
        6,
        "Среди авторов много недавно созданных аккаунтов.",
        `${newAccounts} из ${total} авторов младше 30 дней.`,
      ),
    );
  } else if (newAccountShare >= 15) {
    factors.push(
      buildFactor(
        "new_accounts",
        "Есть новые аккаунты",
        2,
        "Часть отзывов оставлена недавно созданными аккаунтами.",
        `${newAccounts} из ${total} авторов младше 30 дней.`,
      ),
    );
  }

  if (allFive && total >= 10) {
    factors.push(
      buildFactor(
        "rating_skew",
        "Только максимальные оценки",
        12,
        "Все отзывы выборки — пятёрки, что нетипично для длительной истории.",
        `${fiveStars} из ${total} отзывов с оценкой 5.`,
      ),
    );
  } else if (fiveShare >= 90 && total >= 10) {
    factors.push(
      buildFactor(
        "rating_skew",
        "Сильный перекос в пятёрки",
        8,
        "Доля максимальных оценок нетипично высока.",
        `${fiveShare}% отзывов с оценкой 5.`,
      ),
    );
  } else if (bimodal) {
    factors.push(
      buildFactor(
        "rating_skew",
        "Бимодальное распределение оценок",
        3,
        "Оценки делятся на восторженные и резко негативные почти без середины.",
        `5★ — ${fiveShare}%, 1–2★ — ${percent(lowStars, total)}%.`,
      ),
    );
  }

  if (noNegative) {
    const impact = total >= 15 ? 8 : total >= 10 ? 5 : 0;
    if (impact > 0) {
      factors.push(
        buildFactor(
          "no_negative",
          "Полное отсутствие негатива",
          impact,
          "Среди отзывов нет ни нейтральных, ни отрицательных — картина выглядит идеализированной.",
          `${total} отзывов, все с оценкой 5.`,
        ),
      );
    }
  }

  if (contradictions > 0) {
    factors.push(
      buildFactor(
        "contradictions",
        "Противоречие текста и оценки",
        contradictions >= 3 ? 10 : 5,
        "Текст отзыва расходится с выставленной оценкой.",
        `${contradictions} отзыв(ов) с противоречием.`,
      ),
    );
  }

  if (uniformIntervals > 0) {
    factors.push(
      buildFactor(
        "uniform_intervals",
        "Одинаковые интервалы между отзывами",
        uniformIntervals,
        "Отзывы появляются с подозрительно ровной периодичностью.",
        "Большинство интервалов между отзывами одинаковы.",
      ),
    );
  }

  const recentShare = percent(reviewsLast30Days, total);
  if (total >= 8 && recentShare >= 60) {
    factors.push(
      buildFactor(
        "artificial_activity",
        "Искусственная активность",
        8,
        "Основная часть отзывов появилась в последний месяц.",
        `${reviewsLast30Days} из ${total} отзывов за 30 дней.`,
      ),
    );
  } else if (total >= 8 && recentShare >= 40) {
    factors.push(
      buildFactor(
        "artificial_activity",
        "Повышенная активность за месяц",
        4,
        "За последний месяц отзывов больше, чем обычно.",
        `${reviewsLast30Days} из ${total} отзывов за 30 дней.`,
      ),
    );
  }

  const riskScore = Math.max(0, Math.min(100, factors.reduce((sum, factor) => sum + factor.impact, 0)));
  const level: FraudLevel = riskScore >= 60 ? "high" : riskScore >= 30 ? "medium" : "low";

  const stats: ReviewStats = {
    total,
    positive,
    neutral,
    negative,
    averageRating,
    reviewsLast30Days,
    longestBurst7Days,
    duplicateGroups,
    templateSharePercent,
    contradictions,
    zeroActivityAuthors,
  };

  const uniqueAuthors = new Set(reviews.map((review) => normalizeText(review.authorName))).size;
  const positiveSignals: string[] = [];
  if (total === 0) {
    positiveSignals.push("Отзывов пока нет — риск накрутки оценивать не на чем.");
  } else {
    if (uniqueAuthors / total >= 0.85) positiveSignals.push("Отзывы оставляют разные авторы.");
    if (negative + neutral > 0) positiveSignals.push("Есть сдержанные и негативные отзывы — картина не идеализирована.");
    if (longestBurst7Days <= 2) positiveSignals.push("Нет резких всплесков отзывов.");
    const activeAuthors = reviews.filter(
      (review) => (review.authorReviewsCount ?? 0) >= 2,
    ).length;
    if (activeAuthors / total >= 0.5) positiveSignals.push("У большинства авторов есть история на площадке.");
    if (duplicateGroups === 0) positiveSignals.push("Тексты отзывов не повторяются.");
    const verifiedDeals = reviews.filter((review) => review.dealVerified).length;
    if (verifiedDeals / total >= 0.5) positiveSignals.push("Большинство отзывов подтверждены сделкой.");
    if (templatePhraseMembers / total < 0.2) positiveSignals.push("В отзывах мало общих шаблонных фраз.");
  }

  return {
    riskScore,
    level,
    label: FRAUD_LEVEL_META[level].label,
    factors,
    positiveSignals,
    stats,
    methodVersion: REVIEW_METHOD_VERSION,
    disclaimer: DISCLAIMER,
  };
}
