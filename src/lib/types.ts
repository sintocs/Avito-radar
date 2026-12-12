/**
 * Общие типы контракта между UI и сервером.
 * Здесь нет серверного кода — файл безопасно импортировать в клиентские компоненты.
 */

/* ------------------------------------------------------------------ */
/* Справочники                                                         */
/* ------------------------------------------------------------------ */

export type Condition = "new" | "like_new" | "good" | "used" | "for_parts";

export type ListingCategory =
  | "smartphones"
  | "laptops"
  | "gaming"
  | "audio"
  | "tablets"
  | "appliances"
  | "bikes"
  | "photo"
  | "watches"
  | "other";

export type DeliveryType = "delivery" | "pickup" | "both";

export type SortKey =
  | "relevance"
  | "price_asc"
  | "price_desc"
  | "seller"
  | "newest"
  | "review_safety";

/* ------------------------------------------------------------------ */
/* Базовые сущности                                                    */
/* ------------------------------------------------------------------ */

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Listing {
  id: string;
  /** Заголовок объявления. */
  title: string;
  description: string;
  price: number;
  city: string;
  region?: string;
  coordinates?: Coordinates;
  publishedAt: string;
  condition: Condition;
  category: ListingCategory;
  delivery: DeliveryType;
  images: string[];
  /** Метки содержимого фото — используются только демо-анализом несоответствия. */
  imageLabels?: string[];
  /** Ссылка на оригинальное объявление или на поиск Avito для демо-данных. */
  url: string;
  sellerId: string;
  characteristics: Array<{ label: string; value: string }>;
  viewsCount?: number;
  source: "demo" | "avito";
  /**
   * Кэш медианной цены похожих предложений.
   * В продакшене обновляется фоновой задачей, в демо задан в фикстурах.
   */
  marketPrice?: number;
  /** ID объявления у внешнего провайдера/биржи. У демо-лотов отсутствует. */
  externalId?: string;
}

export interface RatingHistoryPoint {
  /** ISO-дата начала периода. */
  period: string;
  rating: number;
  reviewsCount: number;
}

export interface Seller {
  id: string;
  name: string;
  city: string;
  rating: number;
  reviewsCount: number;
  joinedAt: string;
  activeListings: number;
  closedDeals: number;
  responseTimeMinutes?: number;
  isVerified?: boolean;
  isBusiness?: boolean;
  /** Распределение всех отзывов, если известно. Для демо задано в фикстурах. */
  reviewBreakdown?: ReviewDistribution;
  ratingHistory: RatingHistoryPoint[];
}

export interface SellerReview {
  id: string;
  sellerId: string;
  authorName: string;
  rating: number;
  text: string;
  publishedAt: string;
  authorReviewsCount?: number;
  authorAccountAgeDays?: number;
  dealVerified?: boolean;
  productTitle?: string;
}

/* ------------------------------------------------------------------ */
/* Анализ объявления                                                   */
/* ------------------------------------------------------------------ */

export type ScoreComponentKey =
  | "relevance"
  | "price"
  | "seller"
  | "description"
  | "freshness"
  | "photos";

export type ScoreLevel = "excellent" | "good" | "fair" | "risky";

export type RiskSeverity = "info" | "low" | "medium" | "high";

export interface ScoreBreakdownItem {
  key: ScoreComponentKey;
  label: string;
  /** Вес компонента в процентах: 30, 20, 25, 10, 5, 10. */
  weightPct: number;
  /** Оценка компонента 0–100. */
  score: number;
  /** Вклад в итоговый балл = score * weight / 100. */
  weightedScore: number;
  explanation: string;
  positives: string[];
  negatives: string[];
}

export interface ListingWarning {
  code: string;
  severity: RiskSeverity;
  title: string;
  description: string;
}

export interface RelevanceAnalysis {
  score: number;
  matchedTerms: string[];
  missingTerms: string[];
  titleMatch: boolean;
  explanation: string;
}

export interface PriceAnalysis {
  score: number;
  benchmark: number;
  /** Отрицательное значение — цена ниже рынка. */
  deltaPercent: number;
  level: "below" | "at" | "above" | "unknown";
  sampleSize: number;
  explanation: string;
}

export interface DescriptionQualityAnalysis {
  score: number;
  wordCount: number;
  hasSpecifications: boolean;
  missingSpecs: string[];
  duplicateOf?: {
    listingId: string;
    title: string;
    similarityPercent: number;
  };
  /** Найденные подозрительные формулировки (дополнение к контракту). */
  suspiciousPhrases?: string[];
  explanation: string;
}

export interface PhotosAnalysis {
  score: number;
  count: number;
  mismatch: boolean;
  notes: string[];
  explanation: string;
}

export interface ListingAnalysis {
  overallScore: number;
  level: ScoreLevel;
  label: string;
  summary: string;
  breakdown: ScoreBreakdownItem[];
  /** Короткие объяснения для карточки: «Цена ниже средней на 12%» и т. п. */
  explanation: string[];
  warnings: ListingWarning[];
  relevance: RelevanceAnalysis;
  price: PriceAnalysis;
  descriptionQuality: DescriptionQualityAnalysis;
  photos: PhotosAnalysis;
}

/* ------------------------------------------------------------------ */
/* Анализ отзывов и продавца                                           */
/* ------------------------------------------------------------------ */

export type FraudLevel = "low" | "medium" | "high";

export interface FraudFactor {
  code: string;
  label: string;
  severity: RiskSeverity;
  /** Вклад фактора в риск, в пунктах 0–100. */
  impact: number;
  description: string;
  evidence?: string;
}

export interface ReviewStats {
  total: number;
  positive: number;
  neutral: number;
  negative: number;
  averageRating: number;
  reviewsLast30Days: number;
  longestBurst7Days: number;
  duplicateGroups: number;
  templateSharePercent: number;
  contradictions: number;
  zeroActivityAuthors: number;
}

export interface ReviewFraudAnalysis {
  /** 0 — признаков не найдено, 100 — максимальный риск. */
  riskScore: number;
  level: FraudLevel;
  /** «Низкий риск накрутки» и т. п. */
  label: string;
  factors: FraudFactor[];
  positiveSignals: string[];
  stats: ReviewStats;
  methodVersion: string;
  disclaimer: string;
}

export interface ReviewDistribution {
  positive: number;
  neutral: number;
  negative: number;
}

export interface TrustFactor {
  code: string;
  label: string;
  /** Вклад в индекс доверия в пунктах, может быть отрицательным. */
  impact: number;
  direction: "positive" | "negative" | "neutral";
  description: string;
}

export interface SellerAnalysis {
  trustScore: number;
  level: FraudLevel;
  label: string;
  factors: TrustFactor[];
  reviewDistribution: ReviewDistribution;
  /** Проценты 0–100, сумма ~100. */
  reviewPercentages: ReviewDistribution;
  averageReviewRating: number;
  joinedDaysAgo: number;
  fraud: ReviewFraudAnalysis;
  summary: string;
}

/* ------------------------------------------------------------------ */
/* Поиск                                                               */
/* ------------------------------------------------------------------ */

export interface SearchFilters {
  q: string;
  minPrice?: number;
  maxPrice?: number;
  city?: string;
  radiusKm?: number;
  condition?: Condition;
  category?: ListingCategory;
  delivery?: DeliveryType;
  minSellerRating?: number;
  /** 1, 3, 7, 30 */
  publishedWithinDays?: number;
  sort?: SortKey;
  page?: number;
}

export interface NormalizedSearch {
  q: string;
  minPrice?: number;
  maxPrice?: number;
  city?: string;
  radiusKm?: number;
  condition?: Condition;
  category?: ListingCategory;
  delivery?: DeliveryType;
  minSellerRating?: number;
  publishedWithinDays?: number;
  sort: SortKey;
  page: number;
  perPage: number;
}

export interface ParsedQuery {
  raw: string;
  keywords: string[];
  minPrice?: number;
  maxPrice?: number;
  category?: ListingCategory;
  condition?: Condition;
  city?: string;
  notes: string[];
}

export interface SearchFacetOption {
  value: string;
  label: string;
  count: number;
}

export interface SearchFacets {
  cities: SearchFacetOption[];
  categories: SearchFacetOption[];
  conditions: SearchFacetOption[];
}

export interface SearchSummary {
  total: number;
  medianPrice: number;
  minPrice: number;
  maxPrice: number;
  lowRiskShare: number;
  averageScore: number;
}

export interface ListingWithAnalysis {
  listing: Listing;
  seller: Seller;
  analysis: ListingAnalysis;
  sellerAnalysis: SellerAnalysis;
}

export interface SearchResult {
  query: NormalizedSearch;
  parsed: ParsedQuery;
  items: ListingWithAnalysis[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
  summary: SearchSummary;
  facets: SearchFacets;
  demo: boolean;
  tookMs: number;
}

export interface SellerProfile {
  seller: Seller;
  analysis: SellerAnalysis;
  listings: ListingWithAnalysis[];
  reviews: SellerReview[];
  demo: boolean;
}

/* ------------------------------------------------------------------ */
/* Аккаунт, сохранённые поиски, уведомления                            */
/* ------------------------------------------------------------------ */

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
}

export interface OtpChallengeResult {
  challengeId: string;
  expiresAt: string;
  /** Только в demo-режиме, в production код приходит письмом. */
  demoCode?: string;
}

export interface SavedSearch {
  id: string;
  userId: string;
  title: string;
  filters: SearchFilters;
  queryString: string;
  notify: boolean;
  createdAt: string;
  lastCheckedAt: string;
  newMatchesCount: number;
  /** ID объявлений, уже показанных пользователю (для будущего refresh). */
  seenListingIds?: string[];
}

export type NotificationKind = "new_matches" | "price_drop" | "system";

export interface AppNotification {
  id: string;
  userId: string;
  kind: NotificationKind;
  title: string;
  body: string;
  href: string;
  imageUrl?: string;
  readAt: string | null;
  createdAt: string;
}

/* ------------------------------------------------------------------ */
/* API                                                                 */
/* ------------------------------------------------------------------ */

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
