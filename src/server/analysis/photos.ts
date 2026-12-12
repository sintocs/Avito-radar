import type { Listing, ListingCategory, PhotosAnalysis } from "../../lib/types";
import { normalizeText, tokenize } from "./text";

/** Какие категории обозначают служебные метки содержимого фото. */
const LABEL_CATEGORIES: Record<string, ListingCategory> = {
  iphone: "smartphones",
  smartphone: "smartphones",
  samsung: "smartphones",
  телефон: "smartphones",
  смартфон: "smartphones",
  macbook: "laptops",
  laptop: "laptops",
  ноутбук: "laptops",
  playstation: "gaming",
  console: "gaming",
  консоль: "gaming",
  gamepad: "gaming",
  controller: "gaming",
  геймпад: "gaming",
  nintendo: "gaming",
  switch: "gaming",
  headphones: "audio",
  headphone: "audio",
  наушники: "audio",
  airpods: "audio",
  speaker: "audio",
  колонка: "audio",
  ipad: "tablets",
  tablet: "tablets",
  планшет: "tablets",
  dyson: "appliances",
  vacuum: "appliances",
  пылесос: "appliances",
  coffee: "appliances",
  кофемашина: "appliances",
  bike: "bikes",
  bicycle: "bikes",
  велосипед: "bikes",
  watch: "watches",
  часы: "watches",
  camera: "photo",
  фотоаппарат: "photo",
  камера: "photo",
};

export function analyzePhotos(listing: Listing): PhotosAnalysis {
  const count = listing.images.length;
  const notes: string[] = [];
  let score: number;

  if (count === 0) {
    score = 10;
    notes.push("Фотографий нет — состояние товара оценить невозможно.");
  } else if (count === 1) {
    score = 55;
    notes.push("Только одно фото — попросите дополнительные снимки дефектов и комплекта.");
  } else if (count === 2) {
    score = 70;
    notes.push("Два фото — базовое представление о товаре есть.");
  } else if (count === 3) {
    score = 82;
    notes.push("Три фото — достаточно для первичной оценки.");
  } else {
    score = 90;
    notes.push("Много фотографий — удобно оценить состояние.");
  }

  const labelCategories = new Set<ListingCategory>();
  for (const label of listing.imageLabels ?? []) {
    for (const token of tokenize(label)) {
      const normalized = normalizeText(token);
      const category = LABEL_CATEGORIES[normalized];
      if (category) labelCategories.add(category);
    }
  }

  const mismatch = labelCategories.size > 0 && [...labelCategories].some((category) => category !== listing.category);

  if (mismatch) {
    score = Math.max(5, score - 40);
    notes.push("Метки содержимого фото указывают на другую категорию товара.");
  } else if (labelCategories.size > 0 && count > 0) {
    score = Math.min(100, score + 5);
  }

  const explanation = mismatch
    ? "Фотографии не соответствуют заявленному товару — это серьёзный повод для проверки."
    : count === 0
      ? "Нет фотографий: невозможно проверить внешнее состояние и комплектацию."
      : `Фотографий: ${count}. ${labelCategories.size > 0 ? "Содержимое снимков соответствует категории." : "Метки содержимого не заданы."}`;

  return { score, count, mismatch, notes, explanation };
}
