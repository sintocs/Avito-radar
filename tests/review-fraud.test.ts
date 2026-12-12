import { describe, expect, it } from "vitest";
import { REVIEW_METHOD_VERSION } from "../src/lib/constants";
import type { SellerReview } from "../src/lib/types";
import { analyzeReviewFraud } from "../src/server/analysis/review-fraud";
import { buildDemoDataset } from "../src/server/demo/data";

const NOW = new Date("2026-04-01T10:00:00.000Z");
const DAY_MS = 86_400_000;
const data = buildDemoDataset(NOW);

function reviewsOf(sellerId: string): SellerReview[] {
  return data.reviews.filter((review) => review.sellerId === sellerId);
}

function makeReview(
  index: number,
  daysAgo: number,
  rating: number,
  text: string,
  author = `Автор ${index}`,
): SellerReview {
  return {
    id: `synthetic-${index}`,
    sellerId: "synthetic",
    authorName: author,
    rating,
    text,
    publishedAt: new Date(NOW.getTime() - daysAgo * DAY_MS).toISOString(),
    authorReviewsCount: 6,
    authorAccountAgeDays: 500,
    dealVerified: true,
  };
}

const VARIED_TEXTS = [
  "Купил смартфон, состояние совпало с описанием, продавец ответил быстро.",
  "Ноутбук пришёл в надёжной упаковке, проверили при встрече.",
  "Приставка в полном комплекте, продавец показал все кабели.",
  "Наушники звучат отлично, продавец подробно рассказал о настройке.",
  "Планшет работает без нареканий, батарея держит весь день.",
  "Часы пришли с полным комплектом, ремешок в идеальном состоянии.",
  "Пылесос проверили на месте, мощность соответствует описанию.",
  "Велосипед после обслуживания, продавец помог с настройкой.",
  "Кофемашина новая в упаковке, продавец показал гарантийный талон.",
  "Фотоаппарат без дефектов, пробег затвора совпал с заявленным.",
];

describe("review-fraud: демо-сценарии", () => {
  it("чистые отзывы дают низкий риск и точную подпись", () => {
    const analysis = analyzeReviewFraud(reviewsOf("seller-dmitry"), { now: NOW });
    expect(analysis.riskScore).toBeLessThan(30);
    expect(analysis.level).toBe("low");
    expect(analysis.label).toBe("Низкий риск накрутки");
    expect(analysis.factors).toHaveLength(0);
  });

  it("высокий риск: шаблоны, всплеск, новые авторы, нет негатива", () => {
    const analysis = analyzeReviewFraud(reviewsOf("seller-oksana"), { now: NOW });
    expect(analysis.riskScore).toBeGreaterThanOrEqual(60);
    expect(analysis.level).toBe("high");
    expect(analysis.label).toBe("Высокий риск накрутки");
    const codes = analysis.factors.map((factor) => factor.code);
    expect(codes).toEqual(
      expect.arrayContaining(["duplicate_texts", "review_burst", "low_activity_authors", "no_negative", "rating_skew"]),
    );
    expect(analysis.stats.longestBurst7Days).toBeGreaterThanOrEqual(8);
    expect(analysis.stats.zeroActivityAuthors).toBe(analysis.stats.total);
    expect(analysis.stats.templateSharePercent).toBeGreaterThanOrEqual(60);
    expect(analysis.stats.negative).toBe(0);
  });

  it("средний риск: часть шаблонов и всплеск, но есть критика", () => {
    const analysis = analyzeReviewFraud(reviewsOf("seller-ivan"), { now: NOW });
    expect(analysis.riskScore).toBeGreaterThanOrEqual(30);
    expect(analysis.riskScore).toBeLessThan(60);
    expect(analysis.level).toBe("medium");
    expect(analysis.label).toBe("Средний риск накрутки");
    expect(analysis.stats.negative).toBeGreaterThan(0);
  });

  it("честные отзывы при низком рейтинге не считаются накруткой", () => {
    const analysis = analyzeReviewFraud(reviewsOf("seller-marina"), { now: NOW });
    expect(analysis.level).toBe("low");
    expect(analysis.positiveSignals.length).toBeGreaterThan(0);
  });

  it("дисклеймер подчёркивает вероятностный характер и версия методики указана", () => {
    const analysis = analyzeReviewFraud(reviewsOf("seller-oksana"), { now: NOW });
    expect(analysis.disclaimer).toContain("вероятност");
    expect(analysis.methodVersion).toBe(REVIEW_METHOD_VERSION);
  });
});

describe("review-fraud: отдельные сигналы", () => {
  it("находит группы одинаковых текстов", () => {
    const text = "Отличный продавец! Всё быстро, рекомендую!";
    const reviews = [
      ...Array.from({ length: 6 }, (_, index) => makeReview(index, 10 + index * 5, 5, text)),
      makeReview(6, 50, 4, "Товар пришёл вовремя, упаковка целая."),
      makeReview(7, 60, 3, "Была задержка, но продавец предупредил."),
      makeReview(8, 70, 2, "Состояние хуже описания, пришлось чинить."),
      makeReview(9, 80, 5, "Второй раз покупаю, всё стабильно."),
    ];
    const analysis = analyzeReviewFraud(reviews, { now: NOW });
    expect(analysis.stats.duplicateGroups).toBeGreaterThanOrEqual(1);
    expect(analysis.factors.map((factor) => factor.code)).toContain("duplicate_texts");
  });

  it("находит всплеск отзывов за семь дней", () => {
    const reviews = [0, 1, 2, 3, 4, 5, 30, 60, 90, 120].map((daysAgo, index) =>
      makeReview(index, daysAgo, [5, 4, 5, 3, 4, 2, 5, 4, 3, 2][index], VARIED_TEXTS[index]),
    );
    const analysis = analyzeReviewFraud(reviews, { now: NOW });
    expect(analysis.stats.longestBurst7Days).toBe(6);
    expect(analysis.factors.map((factor) => factor.code)).toContain("review_burst");
  });

  it("отмечает отсутствие негатива при большой выборке", () => {
    const reviews = Array.from({ length: 20 }, (_, index) =>
      makeReview(index, index * 15, 5, VARIED_TEXTS[index % VARIED_TEXTS.length] + ` Покупка ${index + 1}.`),
    );
    const analysis = analyzeReviewFraud(reviews, { now: NOW });
    expect(analysis.factors.map((factor) => factor.code)).toContain("no_negative");
    expect(analysis.stats.negative).toBe(0);
  });

  it("находит противоречие текста и оценки", () => {
    const texts = [
      "Ужасный продавец, обман, не рекомендую.",
      "Брак и обман, не советую никому.",
      "Разочарован, товар не работает, не рекомендую.",
    ];
    const reviews = [
      ...texts.map((text, index) => makeReview(index, index * 12, 5, text)),
      ...Array.from({ length: 7 }, (_, index) =>
        makeReview(index + 3, 40 + index * 9, [5, 4, 3, 5, 4, 3, 5][index], VARIED_TEXTS[index + 2]),
      ),
    ];
    const analysis = analyzeReviewFraud(reviews, { now: NOW });
    expect(analysis.stats.contradictions).toBeGreaterThanOrEqual(3);
    expect(analysis.factors.map((factor) => factor.code)).toContain("contradictions");
  });

  it("находит одинаковые интервалы между отзывами", () => {
    const reviews = Array.from({ length: 10 }, (_, index) =>
      makeReview(index, index * 7, [5, 4, 3, 5, 2, 4, 5, 3, 4, 5][index], VARIED_TEXTS[index]),
    );
    const analysis = analyzeReviewFraud(reviews, { now: NOW });
    expect(analysis.factors.map((factor) => factor.code)).toContain("uniform_intervals");
  });
});
