import type {
  Condition,
  DeliveryType,
  FraudLevel,
  ListingCategory,
  ScoreLevel,
  SortKey,
} from "./types";

export const APP_NAME = "Avito Radar";
export const APP_NAME_RU = "Авито Радар";
export const APP_TAGLINE = "Поиск, который объясняет, чему можно доверять";

export const CONDITIONS: Record<Condition, { label: string; short: string; description: string }> = {
  new: {
    label: "Новое",
    short: "Новое",
    description: "Не использовалось, сохранена упаковка",
  },
  like_new: {
    label: "Как новое",
    short: "Как новое",
    description: "Использовалось минимально, без заметных следов",
  },
  good: {
    label: "Хорошее",
    short: "Хорошее",
    description: "Есть лёгкие следы использования, работает исправно",
  },
  used: {
    label: "Б/у",
    short: "Б/у",
    description: "Заметные следы использования, возможны дефекты",
  },
  for_parts: {
    label: "На запчасти",
    short: "На запчасти",
    description: "Не гарантируется работоспособность",
  },
};

export const CATEGORIES: Record<ListingCategory, { label: string; description: string }> = {
  smartphones: { label: "Смартфоны", description: "Телефоны и смартфоны" },
  laptops: { label: "Ноутбуки", description: "Ноутбуки и компьютерная техника" },
  gaming: { label: "Игры и приставки", description: "Консоли, игры и аксессуары" },
  audio: { label: "Аудио и наушники", description: "Наушники, колонки, аудиосистемы" },
  tablets: { label: "Планшеты", description: "Планшеты и электронные книги" },
  appliances: { label: "Техника для дома", description: "Бытовая техника и уход" },
  bikes: { label: "Велосипеды", description: "Велосипеды и спорт" },
  photo: { label: "Фото и видео", description: "Камеры, объективы, дроны" },
  watches: { label: "Часы и аксессуары", description: "Умные и классические часы" },
  other: { label: "Другое", description: "Прочие товары" },
};

export const DELIVERY_TYPES: Record<DeliveryType, { label: string; short: string }> = {
  delivery: { label: "Только доставка", short: "Доставка" },
  pickup: { label: "Только самовывоз", short: "Самовывоз" },
  both: { label: "Доставка и самовывоз", short: "Доставка или самовывоз" },
};

export const SORT_OPTIONS: Array<{ value: SortKey; label: string; hint: string }> = [
  { value: "relevance", label: "По релевантности", hint: "Лучшее совпадение с запросом и общий балл" },
  { value: "newest", label: "Сначала новые", hint: "По дате публикации" },
  { value: "price_asc", label: "Сначала дешевле", hint: "По возрастанию цены" },
  { value: "price_desc", label: "Сначала дороже", hint: "По убыванию цены" },
  { value: "seller", label: "По надёжности продавца", hint: "Индекс доверия продавца" },
  { value: "review_safety", label: "Безопасность отзывов", hint: "Сначала низкий риск накрутки" },
];

export const CITY_OPTIONS = [
  { value: "Москва", label: "Москва", lat: 55.7558, lng: 37.6173 },
  { value: "Санкт-Петербург", label: "Санкт-Петербург", lat: 59.9343, lng: 30.3351 },
  { value: "Казань", label: "Казань", lat: 55.7963, lng: 49.1088 },
  { value: "Екатеринбург", label: "Екатеринбург", lat: 56.8389, lng: 60.6057 },
  { value: "Новосибирск", label: "Новосибирск", lat: 55.0084, lng: 82.9357 },
  { value: "Краснодар", label: "Краснодар", lat: 45.0355, lng: 38.9753 },
  { value: "Нижний Новгород", label: "Нижний Новгород", lat: 56.3269, lng: 44.0059 },
  { value: "Химки", label: "Химки", lat: 55.8892, lng: 37.4455 },
  { value: "Балашиха", label: "Балашиха", lat: 55.7969, lng: 37.9385 },
  { value: "Сочи", label: "Сочи", lat: 43.5855, lng: 39.7231 },
  { value: "Воронеж", label: "Воронеж", lat: 51.672, lng: 39.1843 },
  { value: "Ростов-на-Дону", label: "Ростов-на-Дону", lat: 47.2357, lng: 39.7015 },
];

export const RADIUS_OPTIONS = [
  { value: 0, label: "Только этот город" },
  { value: 25, label: "До 25 км" },
  { value: 50, label: "До 50 км" },
  { value: 100, label: "До 100 км" },
  { value: 250, label: "До 250 км" },
];

export const PUBLISHED_WITHIN_OPTIONS = [
  { value: 1, label: "За сутки" },
  { value: 3, label: "За 3 дня" },
  { value: 7, label: "За неделю" },
  { value: 30, label: "За месяц" },
];

export const SELLER_RATING_OPTIONS = [
  { value: 4.5, label: "4,5 и выше" },
  { value: 4.0, label: "4,0 и выше" },
  { value: 3.5, label: "3,5 и выше" },
];

export const POPULAR_QUERIES = [
  "iPhone 13 до 45 000 ₽",
  "MacBook Air M2",
  "PlayStation 5",
  "Sony WH-1000XM5",
  "Dyson V15",
  "велосипед до 30 000",
];

export const SCORE_LEVEL_META: Record<
  ScoreLevel,
  { label: string; short: string; tone: "success" | "accent" | "warning" | "danger" }
> = {
  excellent: { label: "Отличный вариант", short: "Отлично", tone: "success" },
  good: { label: "Хороший вариант", short: "Хорошо", tone: "accent" },
  fair: { label: "Требует проверки", short: "Средне", tone: "warning" },
  risky: { label: "Высокий риск", short: "Риск", tone: "danger" },
};

export const FRAUD_LEVEL_META: Record<
  FraudLevel,
  { label: string; short: string; tone: "success" | "warning" | "danger" }
> = {
  low: { label: "Низкий риск накрутки", short: "Низкий риск", tone: "success" },
  medium: { label: "Средний риск накрутки", short: "Средний риск", tone: "warning" },
  high: { label: "Высокий риск накрутки", short: "Высокий риск", tone: "danger" },
};

export const TRUST_LEVEL_META: Record<
  FraudLevel,
  { label: string; short: string; tone: "success" | "warning" | "danger" }
> = {
  high: { label: "Высокая надёжность", short: "Надёжный", tone: "success" },
  medium: { label: "Средняя надёжность", short: "Средний", tone: "warning" },
  low: { label: "Низкая надёжность", short: "Осторожно", tone: "danger" },
};

export const DISCLAIMER_SHORT =
  "Сервис помогает сравнивать объявления и продавцов, но не гарантирует безопасность сделки. Проверяйте товар и продавца лично.";

export const DISCLAIMER_FULL = [
  "Оценки формируются автоматически на основе доступных данных объявления и публичных отзывов.",
  "Риск накрутки отзывов — вероятностная аналитическая оценка, а не доказательство недобросовестности продавца.",
  "Сервис не гарантирует достоверность объявлений, сохранность товара и безопасность сделки. Не переводите предоплату незнакомым продавцам.",
  "Данные Avito используются только через официальные API и разрешённые способы доступа. Сервис не обходит CAPTCHA и технические ограничения.",
];

export const REVIEW_METHOD_VERSION = "review-heuristics-1.0";

export const TRUST_WEIGHTS = {
  relevance: 30,
  price: 20,
  seller: 25,
  description: 10,
  freshness: 5,
  photos: 10,
} as const;
