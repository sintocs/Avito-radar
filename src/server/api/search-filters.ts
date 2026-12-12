import { z } from "zod";
import {
  CATEGORIES,
  CITY_OPTIONS,
  CONDITIONS,
  DELIVERY_TYPES,
  PUBLISHED_WITHIN_OPTIONS,
  RADIUS_OPTIONS,
  SORT_OPTIONS,
} from "../../lib/constants";
import type { SearchFilters } from "../../lib/types";

export interface SearchFilterIssue {
  path: string;
  message: string;
}

export type ApiSearchFiltersResult =
  | { ok: true; filters: SearchFilters }
  | { ok: false; issues: SearchFilterIssue[] };

const emptyToUndefined = (value: unknown): unknown =>
  value === undefined || value === null || value === "" ? undefined : value;

function integerParam(min: number, max: number, label: string) {
  return z.preprocess(
    (value) => {
      const normalized = emptyToUndefined(value);
      if (typeof normalized !== "string") return normalized;
      const trimmed = normalized.trim();
      return /^\d+$/.test(trimmed) ? Number(trimmed) : normalized;
    },
    z
      .number({ invalid_type_error: `${label}: ожидается целое число` })
      .int(`${label}: ожидается целое число`)
      .min(min, `${label}: минимум ${min}`)
      .max(max, `${label}: максимум ${max}`)
      .optional(),
  );
}

function ratingParam() {
  return z.preprocess(
    (value) => {
      const normalized = emptyToUndefined(value);
      if (typeof normalized !== "string") return normalized;
      const trimmed = normalized.trim().replace(",", ".");
      return /^\d+(?:\.\d+)?$/.test(trimmed) ? Number(trimmed) : normalized;
    },
    z
      .number({ invalid_type_error: "minSellerRating: ожидается число" })
      .min(0, "minSellerRating: минимум 0")
      .max(5, "minSellerRating: максимум 5")
      .optional(),
  );
}

const cityValues = CITY_OPTIONS.map((city) => city.value) as [string, ...string[]];
const categoryValues = Object.keys(CATEGORIES) as [string, ...string[]];
const conditionValues = Object.keys(CONDITIONS) as [string, ...string[]];
const deliveryValues = Object.keys(DELIVERY_TYPES) as [string, ...string[]];
const sortValues = SORT_OPTIONS.map((option) => option.value) as [string, ...string[]];
const radiusValues = RADIUS_OPTIONS.map((option) => String(option.value)) as [string, ...string[]];
const publishedValues = PUBLISHED_WITHIN_OPTIONS.map((option) => String(option.value)) as [string, ...string[]];

const schema = z
  .object({
    q: z.string().trim().max(200, "q: максимум 200 символов").optional(),
    minPrice: integerParam(0, 100_000_000, "minPrice"),
    maxPrice: integerParam(0, 100_000_000, "maxPrice"),
    city: z.enum(cityValues, { errorMap: () => ({ message: "city: недопустимый город" }) }).optional(),
    radiusKm: z
      .preprocess(
        emptyToUndefined,
        z
          .enum(radiusValues, { errorMap: () => ({ message: "radiusKm: допустимо 0, 25, 50, 100 или 250" }) })
          .transform((value) => Number(value))
          .optional(),
      ),
    condition: z
      .enum(conditionValues, { errorMap: () => ({ message: "condition: недопустимое состояние" }) })
      .optional(),
    category: z
      .enum(categoryValues, { errorMap: () => ({ message: "category: недопустимая категория" }) })
      .optional(),
    delivery: z
      .enum(deliveryValues, { errorMap: () => ({ message: "delivery: недопустимый способ доставки" }) })
      .optional(),
    minSellerRating: ratingParam(),
    publishedWithinDays: z
      .preprocess(
        emptyToUndefined,
        z
          .enum(publishedValues, {
            errorMap: () => ({ message: "publishedWithinDays: допустимо 1, 3, 7 или 30" }),
          })
          .transform((value) => Number(value))
          .optional(),
      ),
    sort: z.enum(sortValues, { errorMap: () => ({ message: "sort: недопустимая сортировка" }) }).optional(),
    page: integerParam(1, 10_000, "page"),
  })
  .superRefine((value, ctx) => {
    if (value.minPrice !== undefined && value.maxPrice !== undefined && value.minPrice > value.maxPrice) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["maxPrice"],
        message: "maxPrice должен быть не меньше minPrice",
      });
    }
  });

/**
 * Строгий разбор query-параметров для REST API поиска.
 * В отличие от HTML-страниц (parseSearchFilters), невалидные значения дают 400,
 * а не молча игнорируются. Неизвестные параметры игнорируются.
 */
export function parseApiSearchFilters(params: URLSearchParams): ApiSearchFiltersResult {
  const raw: Record<string, string> = {};
  for (const [key, value] of params.entries()) raw[key] = value;

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.length > 0 ? issue.path.join(".") : "query",
        message: issue.message,
      })),
    };
  }

  const value = parsed.data;
  return {
    ok: true,
    filters: {
      q: value.q ?? "",
      minPrice: value.minPrice,
      maxPrice: value.maxPrice,
      city: value.city,
      radiusKm: value.radiusKm,
      condition: value.condition as SearchFilters["condition"],
      category: value.category as SearchFilters["category"],
      delivery: value.delivery as SearchFilters["delivery"],
      minSellerRating: value.minSellerRating,
      publishedWithinDays: value.publishedWithinDays,
      sort: value.sort as SearchFilters["sort"],
      page: value.page,
    },
  };
}
