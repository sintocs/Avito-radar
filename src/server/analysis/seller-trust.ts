import { TRUST_LEVEL_META } from "../../lib/constants";
import type {
  FraudLevel,
  ReviewDistribution,
  ReviewFraudAnalysis,
  Seller,
  SellerAnalysis,
  SellerReview,
  TrustFactor,
} from "../../lib/types";
import { clamp } from "../../lib/utils";
import { analyzeReviewFraud } from "./review-fraud";

const DAY_MS = 86_400_000;

export interface SellerAnalysisOptions {
  now?: Date;
  /** Готовый анализ отзывов, чтобы не считать его дважды. */
  fraud?: ReviewFraudAnalysis;
}

function distributionFromReviews(reviews: SellerReview[]): ReviewDistribution {
  return {
    positive: reviews.filter((review) => review.rating >= 4).length,
    neutral: reviews.filter((review) => review.rating === 3).length,
    negative: reviews.filter((review) => review.rating <= 2).length,
  };
}

function toPercentages(distribution: ReviewDistribution): ReviewDistribution {
  const total = distribution.positive + distribution.neutral + distribution.negative;
  if (total <= 0) return { positive: 0, neutral: 0, negative: 0 };
  const positive = Math.round((distribution.positive / total) * 100);
  const neutral = Math.round((distribution.neutral / total) * 100);
  const negative = Math.max(0, 100 - positive - neutral);
  return { positive, neutral, negative };
}

function averageFromDistribution(distribution: ReviewDistribution): number {
  const total = distribution.positive + distribution.neutral + distribution.negative;
  if (total <= 0) return 0;
  const weighted = distribution.positive * 5 + distribution.neutral * 3 + distribution.negative * 1;
  return Math.round((weighted / total) * 10) / 10;
}

function trustLevel(score: number): FraudLevel {
  if (score >= 75) return "high";
  if (score >= 58) return "medium";
  return "low";
}

/**
 * Индекс доверия продавца 0–100: рейтинг, объём отзывов, возраст профиля,
 * активность, верификация, доля негатива и риск накрутки отзывов.
 */
export function analyzeSeller(
  seller: Seller,
  reviews: SellerReview[],
  options: SellerAnalysisOptions = {},
): SellerAnalysis {
  const now = options.now ?? new Date();
  const nowMs = now.getTime();
  const joinedMs = new Date(seller.joinedAt).getTime();
  const joinedDaysAgo = Number.isFinite(joinedMs) ? Math.max(0, Math.floor((nowMs - joinedMs) / DAY_MS)) : 0;

  const fraud = options.fraud ?? analyzeReviewFraud(reviews, { seller, now });
  const sampleDistribution = distributionFromReviews(reviews);
  const reviewDistribution = seller.reviewBreakdown ?? sampleDistribution;
  const reviewPercentages = toPercentages(reviewDistribution);

  const distributionTotal =
    reviewDistribution.positive + reviewDistribution.neutral + reviewDistribution.negative;
  const negativeShare =
    distributionTotal > 0 ? (reviewDistribution.negative / distributionTotal) * 100 : 0;

  const averageReviewRating =
    reviews.length > 0
      ? Math.round((reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length) * 10) / 10
      : averageFromDistribution(reviewDistribution);

  const ratingImpact = Math.round(clamp((seller.rating - 3) / 2, 0, 1) * 40);
  const reviewsImpact = Math.round(Math.min(15, (15 * Math.log10(seller.reviewsCount + 1)) / 2));
  const years = joinedDaysAgo / 365.25;
  const ageImpact = Math.round(Math.min(15, (years / 6) * 15));
  const activityImpact =
    seller.closedDeals >= 20 ? 8 : seller.closedDeals >= 10 ? 6 : seller.closedDeals >= 3 ? 4 : seller.closedDeals >= 1 ? 2 : 0;
  const verificationImpact = (seller.isVerified ? 4 : 0) + (seller.isBusiness ? 3 : 0);
  const negativeImpact =
    negativeShare <= 3 ? 10 : negativeShare <= 7 ? 8 : negativeShare <= 12 ? 6 : negativeShare <= 20 ? 3 : 0;
  const cleanlinessImpact = fraud.riskScore < 30 ? 5 : fraud.riskScore < 60 ? 2 : 0;
  const fraudPenalty = -Math.min(25, Math.round(fraud.riskScore * 0.25));

  const trustScore = Math.max(
    0,
    Math.min(
      100,
      ratingImpact +
        reviewsImpact +
        ageImpact +
        activityImpact +
        verificationImpact +
        negativeImpact +
        cleanlinessImpact +
        fraudPenalty,
    ),
  );
  const level = trustLevel(trustScore);

  const factors: TrustFactor[] = [
    {
      code: "rating",
      label: "Рейтинг продавца",
      impact: ratingImpact,
      direction: ratingImpact >= 28 ? "positive" : ratingImpact >= 15 ? "neutral" : "negative",
      description:
        seller.rating >= 4.5
          ? `Рейтинг ${seller.rating.toFixed(1)} из 5 — выше среднего.`
          : seller.rating >= 4
            ? `Рейтинг ${seller.rating.toFixed(1)} из 5 — средний уровень.`
            : `Рейтинг ${seller.rating.toFixed(1)} из 5 — ниже среднего.`,
    },
    {
      code: "reviews_count",
      label: "Объём отзывов",
      impact: reviewsImpact,
      direction: reviewsImpact >= 10 ? "positive" : reviewsImpact >= 5 ? "neutral" : "negative",
      description: `${seller.reviewsCount} отзывов в профиле — ${
        seller.reviewsCount >= 50 ? "много" : seller.reviewsCount >= 15 ? "умеренно" : "мало"
      } для уверенной оценки.`,
    },
    {
      code: "account_age",
      label: "Возраст профиля",
      impact: ageImpact,
      direction: ageImpact >= 10 ? "positive" : ageImpact >= 4 ? "neutral" : "negative",
      description:
        joinedDaysAgo >= 730
          ? `Профиль на площадке ${Math.floor(joinedDaysAgo / 365)} г. — давняя история.`
          : `Профиль на площадке ${joinedDaysAgo} дн. — истории пока немного.`,
    },
    {
      code: "activity",
      label: "Активность и сделки",
      impact: activityImpact,
      direction: activityImpact >= 6 ? "positive" : activityImpact >= 2 ? "neutral" : "negative",
      description: `${seller.activeListings} активных объявлений, ${seller.closedDeals} закрытых сделок.`,
    },
    {
      code: "verification",
      label: "Подтверждение профиля",
      impact: verificationImpact,
      direction: verificationImpact > 0 ? "positive" : "neutral",
      description:
        verificationImpact > 0
          ? [seller.isVerified ? "телефон подтверждён" : null, seller.isBusiness ? "бизнес-аккаунт" : null]
              .filter(Boolean)
              .join(", ")
          : "Профиль не верифицирован.",
    },
    {
      code: "negative_share",
      label: "Доля негативных отзывов",
      impact: negativeImpact,
      direction: negativeShare <= 7 ? "positive" : negativeShare <= 12 ? "neutral" : "negative",
      description: `${reviewPercentages.negative}% негативных отзывов по распределению оценок.`,
    },
    {
      code: "review_cleanliness",
      label: "Чистота отзывов",
      impact: cleanlinessImpact,
      direction: cleanlinessImpact >= 5 ? "positive" : cleanlinessImpact >= 2 ? "neutral" : "negative",
      description:
        fraud.riskScore < 30
          ? "Признаков накрутки не обнаружено."
          : fraud.riskScore < 60
            ? "Есть отдельные признаки накрутки."
            : "Обнаружены выраженные признаки накрутки отзывов.",
    },
  ];

  if (fraudPenalty < 0) {
    factors.push({
      code: "fraud_penalty",
      label: "Риск накрутки отзывов",
      impact: fraudPenalty,
      direction: "negative",
      description: `Риск ${fraud.riskScore}/100 снижает индекс доверия на ${Math.abs(fraudPenalty)} п.`,
    });
  }

  const summaryParts = [
    `Индекс доверия ${trustScore} из 100 — ${TRUST_LEVEL_META[level].label.toLowerCase()}.`,
    `Рейтинг ${seller.rating.toFixed(1)} из 5 по ${seller.reviewsCount} отзывам.`,
  ];
  if (fraud.riskScore >= 60) summaryParts.push("Высокий риск накрутки отзывов заметно снижает доверие.");
  else if (fraud.riskScore >= 30) summaryParts.push("Умеренные признаки накрутки требуют внимания.");
  if (seller.rating < 4.2) summaryParts.push("Основное ограничение — невысокий рейтинг, даже если отзывы выглядят честными.");
  if (joinedDaysAgo < 365) summaryParts.push("Профиль молодой: истории сделок пока немного.");

  return {
    trustScore,
    level,
    label: TRUST_LEVEL_META[level].label,
    factors,
    reviewDistribution,
    reviewPercentages,
    averageReviewRating,
    joinedDaysAgo,
    fraud,
    summary: summaryParts.join(" "),
  };
}
